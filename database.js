const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcryptjs');

class Database {
  constructor() {
    this.dbPath = path.join(__dirname, '../data/db.json');
  }

  async read() {
    try {
      const data = await fs.readFile(this.dbPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading database:', error);
      return {
        users: [],
        otps: [],
        statements: [],
        payments: [],
        messages: [],
        settings: []
      };
    }
  }

  async write(data) {
    try {
      await fs.writeFile(this.dbPath, JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error('Error writing to database:', error);
      return false;
    }
  }

  // User methods
  async getUsers() {
    const db = await this.read();
    return db.users || [];
  }

  async getUserById(id) {
    const db = await this.read();
    return (db.users || []).find(u => u.id === id);
  }

  async getUserByEmail(email) {
    const db = await this.read();
    return (db.users || []).find(u => u.email && u.email.toLowerCase() === email.toLowerCase());
  }

  async getUserByPhone(phone) {
    const db = await this.read();
    if (!phone) return null;
    // Normalize phone for comparison
    const normalizedPhone = phone.replace(/\D/g, '');
    return (db.users || []).find(u => {
      const userPhone = (u.phone || '').replace(/\D/g, '');
      return userPhone === normalizedPhone;
    });
  }

  async getUserByUsername(username) {
    const db = await this.read();
    return (db.users || []).find(u => u.username && u.username.toLowerCase() === username.toLowerCase());
  }

  async createUser(userData) {
    const db = await this.read();
    const newUser = {
      id: 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      ...userData,
      createdAt: new Date().toISOString()
    };
    
    // Hash password if provided
    if (newUser.password && !newUser.password.startsWith('$2a$')) {
      const salt = bcrypt.genSaltSync(10);
      newUser.password = bcrypt.hashSync(newUser.password, salt);
    }
    
    db.users = db.users || [];
    db.users.push(newUser);
    await this.write(db);
    
    // Return user without password
    const { password, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }

  async updateUser(id, updates) {
    const db = await this.read();
    const index = (db.users || []).findIndex(u => u.id === id);
    if (index === -1) return null;
    
    // Hash password if updating
    if (updates.password && !updates.password.startsWith('$2a$')) {
      const salt = bcrypt.genSaltSync(10);
      updates.password = bcrypt.hashSync(updates.password, salt);
    }
    
    db.users[index] = { ...db.users[index], ...updates };
    await this.write(db);
    
    // Return user without password
    const { password, ...userWithoutPassword } = db.users[index];
    return userWithoutPassword;
  }

  async validateUserPassword(username, password) {
    const db = await this.read();
    const user = (db.users || []).find(u => 
      u.username && u.username.toLowerCase() === username.toLowerCase()
    );
    
    if (!user || !user.password) return false;
    
    return bcrypt.compareSync(password, user.password);
  }

  // OTP methods
  async saveOTP(phone, code, expiresIn = 60000) {
    const db = await this.read();
    const expires = Date.now() + expiresIn;
    
    // Remove expired OTPs
    db.otps = (db.otps || []).filter(o => o.expires > Date.now());
    
    const normalizedPhone = phone.replace(/\D/g, '');
    db.otps.push({
      phone: normalizedPhone,
      code,
      expires
    });
    
    await this.write(db);
    return { phone: normalizedPhone, code, expires };
  }

  async verifyOTP(phone, code) {
    const db = await this.read();
    const normalizedPhone = phone.replace(/\D/g, '');
    
    const otp = (db.otps || []).find(o => 
      o.phone === normalizedPhone && 
      o.code === code && 
      o.expires > Date.now()
    );
    
    if (otp) {
      // Remove used OTP
      db.otps = (db.otps || []).filter(o => !(o.phone === normalizedPhone && o.code === code));
      await this.write(db);
      return true;
    }
    
    return false;
  }

  // Statements methods
  async getStatements(userId = null) {
    const db = await this.read();
    let statements = db.statements || [];
    if (userId) {
      statements = statements.filter(s => s.userId === userId);
    }
    return statements;
  }

  async getStatementById(id) {
    const db = await this.read();
    return (db.statements || []).find(s => s.id === id);
  }

  async createStatement(statementData) {
    const db = await this.read();
    const newStatement = {
      id: 'stmt_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      ...statementData,
      createdAt: new Date().toISOString()
    };
    db.statements = db.statements || [];
    db.statements.push(newStatement);
    await this.write(db);
    return newStatement;
  }

  async updateStatement(id, updates) {
    const db = await this.read();
    const index = (db.statements || []).findIndex(s => s.id === id);
    if (index === -1) return null;
    
    db.statements[index] = { ...db.statements[index], ...updates };
    await this.write(db);
    return db.statements[index];
  }

  async deleteStatement(id) {
    const db = await this.read();
    db.statements = (db.statements || []).filter(s => s.id !== id);
    await this.write(db);
    return true;
  }

  // Payments methods
  async createPayment(paymentData) {
    const db = await this.read();
    const newPayment = {
      id: 'pay_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      ...paymentData,
      date: new Date().toISOString()
    };
    db.payments = db.payments || [];
    db.payments.push(newPayment);
    await this.write(db);
    return newPayment;
  }

  async getPayments(userId = null) {
    const db = await this.read();
    let payments = db.payments || [];
    if (userId) {
      payments = payments.filter(p => p.userId === userId);
    }
    return payments.sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  async getPaymentById(id) {
    const db = await this.read();
    return (db.payments || []).find(p => p.id === id);
  }

  // Messages methods
  async createMessage(messageData) {
    const db = await this.read();
    const newMessage = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      ...messageData,
      date: new Date().toISOString()
    };
    db.messages = db.messages || [];
    db.messages.push(newMessage);
    await this.write(db);
    return newMessage;
  }

  async getMessages() {
    const db = await this.read();
    return (db.messages || []).sort((a, b) => 
      new Date(b.date) - new Date(a.date)
    );
  }

  // Settings methods
  async getSettings(userId) {
    const db = await this.read();
    const settings = (db.settings || []).find(s => s.userId === userId);
    
    if (settings) {
      return settings;
    }
    
    // Return default settings
    return {
      userId,
      companyName: '',
      companyLogo: '',
      language: 'en',
      timezone: 'Africa/Nairobi',
      notifyEmail: 'all',
      accent: 'default',
      mapZoom: 11,
      pendingTopCount: 3,
      updatedAt: new Date().toISOString()
    };
  }

  async saveSettings(userId, settingsData) {
    const db = await this.read();
    const index = (db.settings || []).findIndex(s => s.userId === userId);
    
    const newSettings = {
      ...settingsData,
      userId,
      updatedAt: new Date().toISOString()
    };
    
    if (index === -1) {
      db.settings = db.settings || [];
      db.settings.push(newSettings);
    } else {
      db.settings[index] = { ...db.settings[index], ...newSettings };
    }
    
    await this.write(db);
    return newSettings;
  }
}

module.exports = new Database();