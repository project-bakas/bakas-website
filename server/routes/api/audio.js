const express = require('express');
const router = express.Router();

// Sample endpoint for uploading audio files
router.post('/upload', (req, res) => {
  res.status(200).json({
    status: 'success',
    fileId: 'aud_test_001.wav',
    durationSeconds: 3.42,
    sampleRateHz: 44100,
  });
});

module.exports = router;