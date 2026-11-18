const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');

const uploadDirectory = path.join(__dirname, '..', 'uploads');
const wavMimeTypes = new Set(['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave']);
fs.mkdirSync(uploadDirectory, { recursive: true });

function getAudioExtension(file) {
  if (wavMimeTypes.has(file.mimetype)) return '.wav';
  if (file.mimetype === 'audio/webm') return '.webm';

  const extension = path.extname(file.originalname).toLowerCase();
  if (file.mimetype === 'application/octet-stream' && ['.wav', '.webm'].includes(extension)) {
    return extension;
  }

  return null;
}

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (req, file, callback) => {
    const extension = getAudioExtension(file);
    callback(null, `aud_${crypto.randomUUID()}${extension}`);
  },
});

const parser = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!getAudioExtension(file)) {
      return callback(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
    }
    callback(null, true);
  },
}).single('audioFile');

module.exports = (req, res, next) => {
  parser(req, res, (error) => {
    if (!error) return next();

    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Audio file must be 10MB or smaller.'
        : 'Upload one audio file with MIME type audio/wav or audio/webm.';
      return res.status(status).json({ status: 'error', message });
    }

    return next(error);
  });
};