// backend/routes/lostfound.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// GET all lost & found items with filter
router.get('/', (req, res) => {
  const { type, status, busNumber, search } = req.query;
  let items = db.get('lostFound');

  if (type) {
    items = items.filter(i => i.type.toLowerCase() === type.toLowerCase());
  }
  if (status) {
    items = items.filter(i => i.status.toLowerCase() === status.toLowerCase());
  }
  if (busNumber) {
    items = items.filter(i => i.busNumber.toLowerCase().includes(busNumber.toLowerCase()));
  }
  if (search) {
    const q = search.toLowerCase();
    items = items.filter(i =>
      i.title.toLowerCase().includes(q) ||
      i.description.toLowerCase().includes(q) ||
      (i.category && i.category.toLowerCase().includes(q))
    );
  }

  res.json({ success: true, count: items.length, items });
});

// POST New Lost or Found item
router.post('/', (req, res) => {
  const {
    title,
    type,
    category,
    busNumber,
    tripDate,
    seatLocation,
    description,
    photoUrl,
    reportedByName,
    reportedByPhone,
    reportedByEmail
  } = req.body;

  if (!title || !type || !busNumber || !tripDate) {
    return res.status(400).json({
      success: false,
      message: 'Title, Type (Lost/Found), Bus Number, and Trip Date are required.'
    });
  }

  // Default fallback photo if not provided
  const fallbackPhotos = {
    Electronics: "https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?auto=format&fit=crop&w=400&q=80",
    Document: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=400&q=80",
    "Personal Item": "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=400&q=80",
    Other: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=400&q=80"
  };

  const finalPhotoUrl = photoUrl || fallbackPhotos[category] || fallbackPhotos.Other;

  const newItem = {
    id: `lf_${Date.now()}`,
    title,
    type: type === 'Found' ? 'Found' : 'Lost',
    category: category || 'Personal Item',
    busNumber,
    tripDate,
    seatLocation: seatLocation || 'General Cabin',
    description: description || 'No extra description provided.',
    photoUrl: finalPhotoUrl,
    reportedByName: reportedByName || 'Anonymous User',
    reportedByPhone: reportedByPhone || '',
    reportedByEmail: reportedByEmail || '',
    status: type === 'Found' ? 'Found' : 'Lost',
    createdAt: new Date().toISOString()
  };

  db.insert('lostFound', newItem);

  res.status(201).json({
    success: true,
    message: 'Item posted to Lost & Found board successfully.',
    item: newItem
  });
});

// PUT Claim or resolve lost/found item
router.put('/:id/claim', (req, res) => {
  const item = db.findById('lostFound', req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }

  const { claimedBy, notes } = req.body;
  const updated = db.update('lostFound', item.id, {
    status: 'Claimed',
    claimedAt: new Date().toISOString(),
    claimedBy: claimedBy || 'Verified Owner',
    claimNotes: notes || 'Verified with ID match.'
  });

  res.json({ success: true, message: 'Item marked as Claimed & Returned.', item: updated });
});

module.exports = router;
