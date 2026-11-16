const express = require('express');
const router = express.Router();
const fs = require('node:fs/promises');
const { execFile } = require('child_process');
const path = require('path');
const { parseFile } = require('music-metadata');
const upload = require('../../middlewares/uploadMiddleware');
const { upsertActiveAudioSession } = require('../../models/KioskSession');
const PYTHON_SCRIPT_PATH = path.join(__dirname, "../../../python_dsp/prosody_analysis.py"); // Adjust relative path as needed

function analyzeProsody(filePath, syllables) {
    return new Promise((resolve, reject) => {
        execFile('python', [PYTHON_SCRIPT_PATH, '--audio', filePath, '--syllables', syllables], (error, stdout, stderr) => {
            if (error) {
                return reject(stderr || error.message);
            }
            try {
                // Parse the JSON string printed by your Python script
                const result = JSON.parse(stdout); 
                resolve(result);
            } catch (parseError) {
                reject("Failed to parse Python output: " + stdout);
            }
        });
    });
}

router.post('/upload', upload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ status: 'error', message: 'An audio file is required.' });
  }

  const sessionId = req.body.sessionId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId || '')) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ status: 'error', message: 'A valid sessionId is required.' });
  }

  let durationSeconds;
  let sampleRateHz;

  try {
    const metadata = await parseFile(req.file.path);
    durationSeconds = metadata.format.duration;
    sampleRateHz = metadata.format.sampleRate;
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ status: 'error', message: 'Audio metadata could not be read.' });
  }

  if (!Number.isFinite(durationSeconds) || !Number.isFinite(sampleRateHz)) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ status: 'error', message: 'Audio duration or sample rate could not be determined.' });
  }

  try {
    await upsertActiveAudioSession({
      sessionId,
      filePath: req.file.filename,
      durationSeconds,
      sampleRateHz,
    });
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {});
    const statusCode = error.code === 'SUPABASE_CONFIG_MISSING' ? 503 : 500;
    return res.status(statusCode).json({
      status: 'error',
      message: statusCode === 503 ? 'Audio session storage is not configured.' : 'Audio session could not be saved.',
    });
  }

  let dspResult;
  try {
    const syllables = req.body.syllables || 1; // Default to 1 if not provided to prevent division by 0
    
    dspResult = await analyzeProsody(req.file.path, syllables);
  } catch (error) {
    console.error("DSP API Error:", error);
    return res.status(500).json({ 
        status: 'error', 
        message: 'Audio saved, but DSP analysis failed.', 
        details: error 
    });
  }

  return res.status(200).json({
    status: 'success',
    fileId: req.file.filename,
    durationSeconds,
    sampleRateHz,
    dspMetrics: dspResult
  });
});

module.exports = router;
