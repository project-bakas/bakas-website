const express = require('express');
const router = express.Router();
const fs = require('node:fs/promises');
const upload = require('../../middlewares/uploadMiddleware');
const { processBakasAudio } = require('../../services/mainPipeline');

router.post('/process', upload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ status: 'error', message: 'An audio file is required.' });
  }

  const sessionId = (req.body || {}).sessionId;
  if (req.admin.sessionId !== sessionId) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(403).json({ status: 'error', message: 'The sessionId does not match the authenticated kiosk session.' });
  }

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId || '')) {
    await fs.unlink(req.file.path).catch(() => { });
    return res.status(400).json({ status: 'error', message: 'A valid sessionId is required.' });
  }

  const transcript = req.body.transcript;

  try {
    const kioskResult = await processBakasAudio(req.file, sessionId, transcript);
    return res.status(200).json({ status: 'success', data: kioskResult });
  } catch (error) {
    console.error("Pipeline Error:", error);
    await fs.unlink(req.file.path).catch(() => { });
    return res.status(500).json({ error: 'Pipeline failed', details: error.message });
  }
});

module.exports = router;
