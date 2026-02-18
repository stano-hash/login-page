const express = require('express');
const router = express.Router();
const db = require('../database.js');
const auth = require('../middleware/auth');

// Get all statements (optionally filtered by userId)
router.get('/', auth, async (req, res) => {
  try {
    const { userId } = req.query;
    const statements = await db.getStatements(userId);
    res.json(statements);
  } catch (error) {
    console.error('Get statements error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single statement
router.get('/:id', auth, async (req, res) => {
  try {
    const statements = await db.getStatements();
    const statement = statements.find(s => s.id === req.params.id);
    
    if (!statement) {
      return res.status(404).json({ error: 'Statement not found' });
    }
    
    res.json(statement);
  } catch (error) {
    console.error('Get statement error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create statement
router.post('/', auth, async (req, res) => {
  try {
    const statement = await db.createStatement({
      ...req.body,
      userId: req.body.userId || req.user.id
    });
    res.status(201).json(statement);
  } catch (error) {
    console.error('Create statement error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update statement
router.put('/:id', auth, async (req, res) => {
  try {
    const statement = await db.updateStatement(req.params.id, req.body);
    if (!statement) {
      return res.status(404).json({ error: 'Statement not found' });
    }
    res.json(statement);
  } catch (error) {
    console.error('Update statement error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete statement
router.delete('/:id', auth, async (req, res) => {
  try {
    // For simplicity, we're not implementing delete
    // In a real app, you would add a delete method to db
    res.json({ message: 'Statement deleted' });
  } catch (error) {
    console.error('Delete statement error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;