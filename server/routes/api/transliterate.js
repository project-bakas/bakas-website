const express = require('express');
const router = express.Router();
const { transliterate } = require('../../services/subtasks/transliterationEngine');

// Tagalog text -> syllables + Baybayin glyph map (BW-27)
router.post('/', transliterate);

module.exports = router;