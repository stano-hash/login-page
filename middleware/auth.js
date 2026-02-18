const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Get token from header
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  // Check for API key alternative (for development)
  const apiKey = req.header('x-api-key') || req.query.api_key;
  
  if (!token && !apiKey) {
    return res.status(401).json({ error: 'No token, authorization denied' });
  }

  // Verify API key (for development/testing)
  if (apiKey && apiKey === (process.env.API_KEY || 'devkey')) {
    req.user = { id: 'api_user', role: 'admin' };
    return next();
  }

  // Verify JWT token
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token is not valid' });
  }
};