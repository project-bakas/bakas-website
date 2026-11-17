const express = require('express');
const router = express.Router();
const fs = require('node:fs/promises');
const upload = require('../../middlewares/uploadMiddleware'); 
const { analyzeProsody } = require('../../services/subtasks/dspEngine');

// Route for isolated DSP testing (bypasses the main pipeline)
router.post('/analyze', upload, async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Audio file required for isolated DSP testing.' });
    }

    const syllables = req.body.syllables || 1;

    try {
        const dspMetrics = await analyzeProsody(req.file.path, syllables);

        // Delete the temporary file immediately 
        await fs.unlink(req.file.path).catch(() => {});

        // Return only the raw DSP metrics
        return res.status(200).json({
            status: 'success',
            message: 'Isolated DSP analysis complete',
            data: dspMetrics
        });

    } catch (error) {
        console.error("Isolated DSP Error:", error);
        
        await fs.unlink(req.file.path).catch(() => {});
        
        return res.status(500).json({ 
            error: 'Isolated DSP analysis failed', 
            details: error.message 
        });
    }
});

module.exports = router;