const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'default_secret';

const signToken = (user) => jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'Email already registered.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email: email.toLowerCase(), password: hashed });
    return res.status(201).json({ message: 'Registration successful.', user: { name: user.name, email: user.email } });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = signToken(user);
    return res.json({ token, user: { name: user.name, email: user.email, resumeFileName: user.resumeFileName } });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  const user = req.user;
  return res.json({ user: { name: user.name, email: user.email, resumeFileName: user.resumeFileName } });
});

router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { name, email, password } = req.body;
    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required.' });
    }

    if (email.toLowerCase() !== user.email) {
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(400).json({ message: 'Email already in use.' });
      }
    }

    user.name = name;
    user.email = email.toLowerCase();
    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }
    await user.save();

    const token = signToken(user);
    return res.json({ message: 'Profile updated.', token, user: { name: user.name, email: user.email, resumeFileName: user.resumeFileName } });
  } catch (err) {
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
});

module.exports = router;
