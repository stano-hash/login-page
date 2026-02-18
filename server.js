const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create data directory if it doesn't exist
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database file if it doesn't exist
const dbPath = path.join(dataDir, 'db.json');
if (!fs.existsSync(dbPath)) {
  const bcrypt = require('bcryptjs');
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync('password', salt);
  
  const initialData = {
    users: [
      {
        id: 'admin1',
        username: 'admin',
        password: hashedPassword,
        name: 'Admin User',
        email: 'admin@example.com',
        phone: '+254700000000',
        role: 'admin',
        createdAt: new Date().toISOString()
      }
    ],
    otps: [],
    statements: [
      {
        id: 'stmt_1',
        userId: 'user1',
        date: '2025-01-28',
        description: 'Water Bill - January',
        amount: 'KES 2,450',
        status: 'Pending',
        lat: -1.286389,
        lng: 36.817223
      },
      {
        id: 'stmt_2',
        userId: 'user1',
        date: '2025-01-15',
        description: 'Service Charge',
        amount: 'KES 750',
        status: 'Overdue',
        lat: -1.2921,
        lng: 36.8219
      }
    ],
    payments: [],
    messages: [
      {
        id: 'msg_1',
        text: 'Welcome to the dashboard!',
        userId: 'admin1',
        userName: 'Admin',
        date: new Date().toISOString()
      }
    ],
    settings: []
  };
  fs.writeFileSync(dbPath, JSON.stringify(initialData, null, 2));
  console.log('✅ Database initialized with sample data');
}

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Import routes
const authRoutes = require('./routes/auth');
const statementsRoutes = require('./routes/statements');
const paymentsRoutes = require('./routes/payments');
const mpesaRoutes = require('./routes/mpesa');
const usersRoutes = require('./routes/users');
const messagesRoutes = require('./routes/messages');
const settingsRoutes = require('./routes/settings');

// Use routes
app.use('/api/auth', authRoutes);
app.use('/api/statements', statementsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/mpesa', mpesaRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/settings', settingsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Dashboard API Server',
    version: '1.0.0',
    endpoints: [
      '/api/health',
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/otp/send',
      '/api/auth/otp/verify',
      '/api/statements',
      '/api/payments',
      '/api/users',
      '/api/messages',
      '/api/settings',
      '/api/mpesa/stkpush'
    ],
    documentation: 'See README.md for more information'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`📁 Data directory: ${dataDir}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📝 API Base URL: http://localhost:${PORT}/api\n`);
});

module.exports = app;