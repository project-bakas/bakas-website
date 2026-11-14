const express = require('express');
const router = express.Router();
const fs = require('node:fs/promises');
const { parseFile } = require('music-metadata');
const upload = require('../../middlewares/uploadMiddleware');
const { upsertActiveAudioSession } = require('../../models/KioskSession');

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

  return res.status(200).json({
    status: 'success',
    fileId: req.file.filename,
    durationSeconds,
    sampleRateHz,
  });
});

module.exports = router;
