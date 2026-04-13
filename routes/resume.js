const express = require('express');
const multer = require('multer');
const path = require('path');
const { authMiddleware } = require('../middleware/auth');
const User = require('../models/user');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const extension = path.extname(file.originalname);
    const name = `${req.user._id}-${timestamp}${extension}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  }
});

router.get('/', authMiddleware, async (req, res) => {
  const user = req.user;
  return res.json({ resumeFileName: user.resumeFileName, resumeUrl: user.resumeFileName ? `${req.protocol}://${req.get('host')}/uploads/${user.resumeFileName}` : '' });
});

router.post('/', authMiddleware, upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Resume file is required.' });
  }

  try {
    const user = req.user;
    user.resumeFileName = req.file.filename;
    await user.save();
    return res.json({ message: 'Resume uploaded successfully.', resumeFileName: user.resumeFileName, resumeUrl: `${req.protocol}://${req.get('host')}/uploads/${user.resumeFileName}` });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

module.exports = router;
