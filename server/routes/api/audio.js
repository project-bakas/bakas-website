const express = require('express');
const router = express.Router();
const fs = require('node:fs/promises');
const upload = require('../../middlewares/uploadMiddleware');
const { parseFile } = require('music-metadata');
const { upsertActiveAudioSession } = require('../../models/KioskSession');

// Route for isolated audio ingestion testing (bypasses the main pipeline)
router.post('/upload', upload, async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ status: 'error', message: 'An audio file is required.' });
    }

    const sessionId = (req.body || {}).sessionId;
    if (req.admin.sessionId !== sessionId) {
        await fs.unlink(req.file.path).catch(() => {});
        return res.status(403).json({ status: 'error', message: 'The sessionId does not match the authenticated kiosk session.' });
    }

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId || '')) {
        await fs.unlink(req.file.path).catch(() => {});
        return res.status(400).json({ status: 'error', message: 'A valid sessionId is required.' });
    }

    try {
        const metadata = await parseFile(req.file.path);
        const durationSeconds = metadata.format.duration;
        const sampleRateHz = metadata.format.sampleRate;

        if (!Number.isFinite(durationSeconds) || !Number.isFinite(sampleRateHz)) {
            await fs.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ status: 'error', message: 'Audio duration or sample rate could not be determined.' });
        }

        await upsertActiveAudioSession({
            sessionId,
            filePath: req.file.filename,
            durationSeconds,
            sampleRateHz,
        });

        return res.status(200).json({
            status: 'success',
            message: 'Database ingestion passed QA',
            fileId: req.file.filename,
            durationSeconds,
            sampleRateHz
        });

    } catch (error) {
        console.error("Isolated Audio Ingestion Error:", error);
        
        await fs.unlink(req.file.path).catch(() => {});
        
        const statusCode = error.code === 'SUPABASE_CONFIG_MISSING' ? 503 : 500;
        return res.status(statusCode).json({ 
            status: 'error', 
            message: statusCode === 503 ? 'Audio session storage is not configured.' : 'Database ingestion failed.', 
            details: error.message 
        });
    }
});

module.exports = router;