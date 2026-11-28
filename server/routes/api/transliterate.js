const express = require('express');
const router = express.Router();
const { transliterateText } = require('../../services/subtasks/transliterationEngine');

// Route for isolated transliteration testing (bypasses the main pipeline)
router.post('/transliterate', (req, res) => {
  try {
    const {
      transcript,
      language = 'tl',
      metrics,
      rvol,
      rspeed,
      r_vol,
      r_speed,
    } = req.body || {};

    if (typeof transcript !== 'string' || !transcript.trim()) {
      return res.status(400).json({ status: 'error', message: 'transcript is required' });
    }
    if (language !== 'tl') {
      return res.status(400).json({ status: 'error', message: 'only language "tl" is supported' });
    }

    // Call the cleaned engine
    const prosodyMetrics = metrics && typeof metrics === 'object'
      ? metrics
      : { rvol: rvol ?? r_vol, rspeed: rspeed ?? r_speed };
    const { syllables, glyphMap } = transliterateText(
      transcript,
      prosodyMetrics.rvol === undefined && prosodyMetrics.rspeed === undefined
        ? undefined
        : prosodyMetrics
    );
    
    if (syllables.length === 0) {
      return res.status(422).json({ status: 'error', message: 'transcript has no transliterable letters' });
    }

    return res.status(200).json({
      status: 'success',
      syllables,
      glyphMap,
      glyphVectors: glyphMap,
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

module.exports = router;