const express = require('express');
const router = express.Router();
const db = require('../database');
const auth = require('../middleware/auth');

// Get user settings
router.get('/', auth, async (req, res) => {
  try {
    const settings = await db.getSettings(req.user.id);
    res.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Save user settings
router.post('/', auth, async (req, res) => {
  try {
    const settings = await db.saveSettings(req.user.id, req.body);
    res.json(settings);
  } catch (error) {
    console.error('Save settings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;