const express = require('express');
const router = express.Router();
const fs = require('node:fs/promises');
const upload = require('../../middlewares/uploadMiddleware');
const { processBakasAudio } = require('../../services/mainPipeline');

router.post('/upload', upload, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ status: 'error', message: 'An audio file is required.' });
  }

  const sessionId = req.body.sessionId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId || '')) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ status: 'error', message: 'A valid sessionId is required.' });
  }

  const syllables = req.body.syllables || 1; // Default to 1 if not provided to prevent division by 0

  try {
        // 2. Hand off to the central pipeline
        const kioskResult = await processBakasAudio(req.file, sessionId, syllables);

        // 3. Return the massive compiled payload to Thunderclient/React
        return res.status(200).json({
            status: 'success',
            data: kioskResult
        });

    } catch (error) {
        console.error("Pipeline Error:", error);
        
        // Clean up the uploaded file if the pipeline fails
        await fs.unlink(req.file.path).catch(() => {});
        
        const statusCode = error.code === 'SUPABASE_CONFIG_MISSING' ? 503 : 500;
        return res.status(statusCode).json({ 
            status: 'error', 
            message: statusCode === 503 ? 'Audio session storage is not configured.' : 'Kiosk processing failed.', 
            details: error.message 
        });
    }
});

module.exports = router;
