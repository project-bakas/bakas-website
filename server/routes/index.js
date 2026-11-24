const express = require('express');
const router = express.Router();

const mainRoutes = require('./api/kioskMain'); 
const authRoutes = require('./api/auth');
const authMiddleware = require('../middlewares/authMiddleware');

const audioRoutes = require('./api/audio');
const prosodyRoutes = require('./api/prosody');
const syllabificationRoutes = require('./api/syllabification');
const transliterateRoutes = require('./api/transliterate');

// Mount the routes
router.use('/api/auth', authRoutes);
router.use('/api/kioskMain', authMiddleware, mainRoutes);
router.use('/api/kiosk', authMiddleware, mainRoutes);

router.use('/api/audio', authMiddleware, audioRoutes);       // Tests just Multer + Database save
router.use('/api/prosody', authMiddleware, prosodyRoutes);   // Tests just Python DSP math
router.use('/api/syllabification', authMiddleware, syllabificationRoutes); // Tests just syllabification logic
router.use('/api/transliterate', authMiddleware, transliterateRoutes); // Tests just transliteration logic

module.exports = router;