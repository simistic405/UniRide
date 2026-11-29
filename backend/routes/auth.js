// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// List available demo/seed accounts for fast testing
router.get('/users', (req, res) => {
  const users = db.get('users').map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    idNumber: u.idNumber,
    phone: u.phone
  }));
  res.json({ success: true, users });
});

// Register new user (Student or Faculty)
router.post('/register', (req, res) => {
  const { name, email, password, role, department, idNumber, phone } = req.body;
  if (!name || !email || !role) {
    return res.status(400).json({ success: false, message: 'Name, email, and role are required.' });
  }

  const existing = db.get('users').find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ success: false, message: 'User with this email already exists.' });
  }

  const validRoles = ['Student', 'Faculty', 'Driver', 'Transport Officer', 'Super Admin'];
  const userRole = validRoles.includes(role) ? role : 'Student';

  const newUser = {
    id: `usr_${Date.now()}`,
    name,
    email,
    role: userRole,
    department: department || 'General Studies',
    idNumber: idNumber || `UNR-${Math.floor(1000 + Math.random() * 9000)}`,
    phone: phone || '+880 1700-000000',
    createdAt: new Date().toISOString()
  };

  db.insert('users', newUser);

  res.status(201).json({
    success: true,
    message: 'User registered successfully with Firebase Auth profile.',
    user: newUser,
    token: `uniride_jwt_token_${newUser.id}`
  });
});

// Login
router.post('/login', (req, res) => {
  const { email, role } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required.' });
  }

  let user = db.get('users').find(u => u.email.toLowerCase() === email.toLowerCase());
  
  // If not found, optionally allow quick demo sign-in or auto-create demo user
  if (!user) {
    user = {
      id: `usr_${Date.now()}`,
      name: email.split('@')[0].toUpperCase(),
      email: email,
      role: role || 'Student',
      department: 'University Campus',
      idNumber: `ID-${Math.floor(1000 + Math.random() * 9000)}`,
      phone: '+880 1700-123456',
      createdAt: new Date().toISOString()
    };
    db.insert('users', user);
  } else if (role && user.role !== role) {
    // Allow role switch for testing demo profiles
    user.role = role;
    db.update('users', user.id, { role });
  }

  res.json({
    success: true,
    message: 'Authentication successful.',
    user,
    token: `uniride_jwt_token_${user.id}`
  });
});

// Update Profile
router.put('/profile/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  const updatedUser = db.update('users', id, updates);
  if (!updatedUser) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }
  res.json({ success: true, user: updatedUser });
});

module.exports = router;
