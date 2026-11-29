// backend/routes/notifications.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET all notifications
router.get('/', (req, res) => {
  const { routeId, unreadOnly } = req.query;
  let notifs = db.get('notifications');

  if (routeId) {
    notifs = notifs.filter(n => n.targetRoute === 'all' || n.targetRoute === routeId);
  }
  if (unreadOnly === 'true') {
    notifs = notifs.filter(n => !n.read);
  }

  res.json({
    success: true,
    count: notifs.length,
    unreadCount: notifs.filter(n => !n.read).length,
    notifications: notifs
  });
});

// POST Broadcast new notification / FCM alert
router.post('/broadcast', (req, res) => {
  const { title, message, category, targetRoute } = req.body;
  if (!title || !message) {
    return res.status(400).json({ success: false, message: 'Title and message are required.' });
  }

  const newNotif = {
    id: `notif_${Date.now()}`,
    title,
    message,
    category: category || 'General', // Delay, Route Change, Cancellation, Emergency, General
    targetRoute: targetRoute || 'all',
    timestamp: new Date().toISOString(),
    read: false,
    fcmPayload: {
      notification: { title, body: message },
      data: { category: category || 'General', targetRoute: targetRoute || 'all' }
    }
  };

  db.insert('notifications', newNotif);

  res.status(201).json({
    success: true,
    message: 'Notification and FCM alert broadcasted to subscribed commuters.',
    notification: newNotif
  });
});

// PUT Mark notification as read
router.put('/:id/read', (req, res) => {
  const notif = db.findById('notifications', req.params.id);
  if (!notif) {
    return res.status(404).json({ success: false, message: 'Notification not found.' });
  }

  const updated = db.update('notifications', notif.id, { read: true });
  res.json({ success: true, notification: updated });
});

// PUT Mark all as read
router.put('/read-all', (req, res) => {
  const notifs = db.get('notifications').map(n => ({ ...n, read: true }));
  db.set('notifications', notifs);
  res.json({ success: true, message: 'All notifications marked as read.' });
});

module.exports = router;
