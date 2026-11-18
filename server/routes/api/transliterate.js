const express = require('express');
const router = express.Router();
const { transliterateText } = require('../../services/subtasks/transliterationEngine');

// Route for isolated transliteration testing (bypasses the main pipeline)
router.post('/transliterate', (req, res) => {
  try {
    const { transcript, language = 'tl' } = req.body || {};

    if (typeof transcript !== 'string' || !transcript.trim()) {
      return res.status(400).json({ status: 'error', message: 'transcript is required' });
    }
    if (language !== 'tl') {
      return res.status(400).json({ status: 'error', message: 'only language "tl" is supported' });
    }

    // Call the cleaned engine
    const { syllables, glyphMap } = transliterateText(transcript);
    
    if (syllables.length === 0) {
      return res.status(422).json({ status: 'error', message: 'transcript has no transliterable letters' });
    }

    return res.status(200).json({ status: 'success', syllables, glyphMap });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

module.exports = router;