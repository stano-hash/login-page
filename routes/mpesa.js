const express = require('express');
const router = express.Router();
const axios = require('axios');
const db = require('../database');
const auth = require('../middleware/auth');

// Format phone number for M-Pesa
const formatPhoneNumber = (phone) => {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '254' + cleaned.substring(1);
  } else if (cleaned.startsWith('7')) {
    cleaned = '254' + cleaned;
  } else if (cleaned.startsWith('+254')) {
    cleaned = cleaned.substring(1);
  }
  return cleaned;
};

// Initiate STK Push
router.post('/stkpush', auth, async (req, res) => {
  try {
    const { phone, amount, statementId } = req.body;

    if (!phone || !amount) {
      return res.status(400).json({ error: 'Phone and amount are required' });
    }

    const formattedPhone = formatPhoneNumber(phone);

    // In sandbox mode, simulate successful response
    if (process.env.MPESA_ENVIRONMENT === 'sandbox' || !process.env.MPESA_CONSUMER_KEY) {
      console.log('🔷 M-Pesa Sandbox Mode: Simulating STK Push');
      
      const mockResponse = {
        MerchantRequestID: '29115-34620561-1',
        CheckoutRequestID: 'ws_CO_19112022_173007774',
        ResponseCode: '0',
        ResponseDescription: 'Success. Request accepted for processing',
        CustomerMessage: 'Success. Request accepted for processing'
      };

      // Create payment record
      const payment = await db.createPayment({
        userId: req.user.id,
        statementId,
        amount,
        phone: formattedPhone,
        method: 'mpesa',
        status: 'PENDING',
        mpesaResponse: mockResponse
      });

      return res.json({
        ...mockResponse,
        id: payment.id
      });
    }

    // Real M-Pesa integration would go here
    // This requires actual M-Pesa API credentials
    res.json({
      message: 'M-Pesa integration configured',
      note: 'Set MPESA_* environment variables for production'
    });

  } catch (error) {
    console.error('STK Push error:', error);
    res.status(500).json({ error: 'STK Push failed' });
  }
});

// M-Pesa callback endpoint
router.post('/callback', (req, res) => {
  console.log('M-Pesa Callback received:', JSON.stringify(req.body, null, 2));
  
  // Always respond with success to M-Pesa
  res.json({ 
    ResultCode: 0, 
    ResultDesc: 'Success' 
  });
});

// Check transaction status
router.get('/status/:id', auth, async (req, res) => {
  try {
    const payments = await db.getPayments();
    const payment = payments.find(p => p.id === req.params.id);
    
    if (!payment) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    
    res.json(payment);
  } catch (error) {
    console.error('Get status error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;