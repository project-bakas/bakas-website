const express = require('express');
const router = express.Router();

const mainRoutes = require('./api/kioskMain'); 

const audioRoutes = require('./api/audio');
const prosodyRoutes = require('./api/prosody');
const transliterateRoutes = require('./api/transliterate');

// Mount the routes
router.use('/api/kioskMain', mainRoutes); 

router.use('/api/audio', audioRoutes);       // Tests just Multer + Database save
router.use('/api/prosody', prosodyRoutes);   // Tests just Python DSP math

module.exports = router;