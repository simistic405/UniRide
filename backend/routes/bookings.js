// backend/routes/bookings.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Calculate crowd level
function calculateCrowdLevel(bookedCount, totalSeats = 32) {
  const percentage = (bookedCount / totalSeats) * 100;
  if (percentage < 50) return 'Low';
  if (percentage <= 85) return 'Moderate';
  return 'High';
}

// GET all bookings or filter by userId
router.get('/', (req, res) => {
  const { userId, tripId } = req.query;
  let bookings = db.get('bookings');

  if (userId) {
    bookings = bookings.filter(b => b.userId === userId);
  }
  if (tripId) {
    bookings = bookings.filter(b => b.tripId === tripId);
  }

  res.json({ success: true, count: bookings.length, bookings });
});

// POST Create new booking
router.post('/', (req, res) => {
  const { tripId, userId, seatNumber, boardingStop, dropoffStop } = req.body;

  if (!tripId || !userId || !seatNumber) {
    return res.status(400).json({ success: false, message: 'Trip ID, User ID, and Seat Number are required.' });
  }

  const trip = db.findById('trips', tripId);
  if (!trip) {
    return res.status(404).json({ success: false, message: 'Trip not found.' });
  }

  const user = db.findById('users', userId);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  const bookedSeats = trip.bookedSeats || [];
  if (bookedSeats.includes(seatNumber)) {
    return res.status(409).json({ success: false, message: `Seat ${seatNumber} is already reserved by another passenger.` });
  }

  // Add seat to trip
  bookedSeats.push(seatNumber);
  const newCrowdLevel = calculateCrowdLevel(bookedSeats.length, trip.totalSeats || 32);
  db.update('trips', tripId, { bookedSeats, crowdLevel: newCrowdLevel });

  // Update corresponding bus passenger count & crowd status
  if (trip.busId) {
    db.update('buses', trip.busId, {
      currentPassengerCount: bookedSeats.length,
      currentCrowdStatus: newCrowdLevel
    });
  }

  const bookingCode = `UNR-${Math.floor(1000 + Math.random() * 9000)}-${seatNumber}`;
  const newBooking = {
    id: `bkg_${Date.now()}`,
    bookingCode,
    tripId: trip.id,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    userRole: user.role,
    busNumber: trip.busNumber,
    routeName: trip.routeName,
    seatNumber,
    boardingStop: boardingStop || 'University Campus Main Gate',
    dropoffStop: dropoffStop || 'End Destination',
    bookingDate: new Date().toISOString(),
    status: 'Confirmed',
    qrCode: `UNR-QR-${trip.id}-${seatNumber}-${user.id}`
  };

  db.insert('bookings', newBooking);

  res.status(201).json({
    success: true,
    message: `Seat ${seatNumber} booked successfully!`,
    booking: newBooking,
    tripUpdated: {
      bookedSeats,
      crowdLevel: newCrowdLevel
    }
  });
});

// POST /api/bookings/:id/cancel
router.post('/:id/cancel', (req, res) => {
  const booking = db.findById('bookings', req.params.id);
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Booking not found.' });
  }

  if (booking.status === 'Cancelled') {
    return res.status(400).json({ success: false, message: 'Booking is already cancelled.' });
  }

  // Update booking status
  db.update('bookings', booking.id, { status: 'Cancelled', cancelledAt: new Date().toISOString() });

  // Release seat from trip
  const trip = db.findById('trips', booking.tripId);
  if (trip && trip.bookedSeats) {
    const updatedSeats = trip.bookedSeats.filter(s => s !== booking.seatNumber);
    const newCrowdLevel = calculateCrowdLevel(updatedSeats.length, trip.totalSeats || 32);
    db.update('trips', trip.id, { bookedSeats: updatedSeats, crowdLevel: newCrowdLevel });

    if (trip.busId) {
      db.update('buses', trip.busId, {
        currentPassengerCount: updatedSeats.length,
        currentCrowdStatus: newCrowdLevel
      });
    }
  }

  res.json({
    success: true,
    message: `Booking for seat ${booking.seatNumber} cancelled and seat released.`
  });
});

module.exports = router;
