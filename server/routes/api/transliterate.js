const express = require('express');
const router = express.Router();
const { transliterate } = require('../../controllers/transliterationController');

// Tagalog text -> syllables + Baybayin glyph map (BW-27)
router.post('/', transliterate);

module.exports = router;