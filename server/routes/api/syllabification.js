const express = require('express');
const router = express.Router();
const { syllabify } = require('../../services/subtasks/syllabificationEngine');

// Route for isolated syllabification testing (bypasses the main pipeline)
router.post('/syllabify', async (req, res) => {
    if (!req.body.text) return res.status(400).json({ error: 'Tagalog text required.' });
    
    try {
        const syllableObjects = syllabify(req.body.text);
        const spokenSyllableCount = syllableObjects.filter(s => s.vowel !== null).length;

        return res.status(200).json({ 
            status: 'success', 
            text: req.body.text, 
            spokenCount: spokenSyllableCount,
            totalArrayLength: syllableObjects.length,
            breakdown: syllableObjects 
        });
    } catch (error) {
        return res.status(500).json({ error: 'Syllabification failed', details: error.message });
    }
});

module.exports = router;