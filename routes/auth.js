const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database.js');


// Generate random 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Login with username/password
router.post('/login', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!password) {
      return res.status(400).json({ error: 'Password is required' });
    }

    // Find user
    let user;
    if (username) {
      user = await db.getUserByUsername(username);
    } else if (email) {
      user = await db.getUserByEmail(email);
    } else {
      return res.status(400).json({ error: 'Username or email required' });
    }

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password (for default admin, accept "password")
    let isMatch = false;
    if (user.username === 'admin' && password === 'password') {
      isMatch = true;
    } else {
      isMatch = await bcrypt.compare(password, user.password || '');
    }

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { name, email, username, password, phone } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Check if user exists
    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await db.createUser({
      name: name || email.split('@')[0],
      email,
      username: username || email.split('@')[0],
      password: hashedPassword,
      phone,
      role: 'user'
    });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = newUser;

    // Create token
    const token = jwt.sign(
      { id: newUser.id, username: newUser.username, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Send OTP
router.post('/otp/send', async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number required' });
    }

    // Generate OTP
    const otp = generateOTP();
    
    // Save OTP to database (expires in 60 seconds)
    await db.saveOTP(phone, otp, 60000);

    // In production, you would send SMS here
    console.log(`📱 OTP for ${phone}: ${otp}`);

    res.json({ 
      message: 'OTP sent successfully',
      // Only return OTP in development mode
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (error) {
    console.error('OTP send error:', error);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// Verify OTP and login/register
router.post('/otp/verify', async (req, res) => {
  try {
    const { phone, code, name } = req.body;

    if (!phone || !code) {
      return res.status(400).json({ error: 'Phone and OTP required' });
    }

    // Verify OTP
    const isValid = await db.verifyOTP(phone, code);
    
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid or expired OTP' });
    }

    // Check if user exists
    let user = await db.getUserByPhone(phone);

    // If user doesn't exist, create one
    if (!user) {
      user = await db.createUser({
        phone,
        name: name || `User_${phone.slice(-4)}`,
        role: 'user',
        verified: true
      });
    }

    // Create token
    const token = jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Remove sensitive data
    const { password, ...userWithoutPassword } = user;

    res.json({
      token,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('OTP verify error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// Logout (client-side only, but included for completeness)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;