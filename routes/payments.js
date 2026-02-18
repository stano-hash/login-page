const express = require('express');
const router = express.Router();
const db = require('../database');
const auth = require('../middleware/auth');

// Get all payments
router.get('/', auth, async (req, res) => {
  try {
    const { userId } = req.query;
    const payments = await db.getPayments(userId);
    res.json(payments);
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create payment
router.post('/', auth, async (req, res) => {
  try {
    const payment = await db.createPayment({
      ...req.body,
      userId: req.body.userId || req.user.id,
      status: 'COMPLETED'
    });
    res.status(201).json(payment);
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single payment
router.get('/:id', auth, async (req, res) => {
  try {
    const payments = await db.getPayments();
    const payment = payments.find(p => p.id === req.params.id);
    
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    
    res.json(payment);
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
