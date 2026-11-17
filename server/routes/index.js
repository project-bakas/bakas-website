const express = require('express');
const router = express.Router();

const mainRoutes = require('./api/kioskMain'); 

const audioRoutes = require('./api/audio');
const prosodyRoutes = require('./api/prosody');
const syllabificationRoutes = require('./api/syllabification');
const transliterateRoutes = require('./api/transliterate');

// Mount the routes
router.use('/api/kioskMain', mainRoutes); 

router.use('/api/audio', audioRoutes);       // Tests just Multer + Database save
router.use('/api/prosody', prosodyRoutes);   // Tests just Python DSP math
router.use('/api/syllabification', syllabificationRoutes); // Tests just syllabification logic
router.use('/api/transliterate', transliterateRoutes); // Tests just transliteration logic

module.exports = router;