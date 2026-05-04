// ═══════════════════════════════════════════════════
// BOOKING ROUTES — /api/bookings
// ═══════════════════════════════════════════════════
const express = require('express');
const { body, validationResult } = require('express-validator');
const Booking = require('../models/Booking');
const emailSvc = require('../config/email');
const { protect, optionalAuth } = require('../middleware/auth');
const router = express.Router();

// ─── PRICING TABLE ───
const VEHICLE_RATES = {
  'Chevrolet Suburban': 220,
  'Lincoln Navigator':  190,
  'Ford Explorer':      150
};

const AIRPORT_RATES = {
  hartford: { JFK: 296, LGA: 286, HPN: 232, EWR: 320, BDL: 0  },
  newhaven: { JFK: 282, LGA: 270, HPN: 192, EWR: 310, BDL: 220 },
  fairfield:{ JFK: 252, LGA: 242, HPN: 197, EWR: 275, BDL: 232 },
  stamford: { JFK: 195, LGA: 185, HPN: 180, EWR: 265, BDL: 280 }
};

// Helper: calculate price
const calcPrice = (serviceType, vehicle, airport, region, hours) => {
  if (serviceType === 'airport_from' || serviceType === 'airport_to') {
    const regionRates = AIRPORT_RATES[region] || AIRPORT_RATES['hartford'];
    const base = regionRates[airport] || VEHICLE_RATES[vehicle];
    const tax  = Math.round(base * 0.10);
    return { base, tax, total: base + tax };
  }
  // Hourly / event / point
  const hrs  = parseFloat(hours) || 2;
  const base = Math.round(VEHICLE_RATES[vehicle] * hrs);
  const tax  = Math.round(base * 0.10);
  return { base, tax, total: base + tax };
};

// ─── CREATE BOOKING ─────────────────────────────────
// POST /api/bookings
router.post('/', optionalAuth, [
  body('serviceType').notEmpty().withMessage('Service type required'),
  body('vehicle').notEmpty().withMessage('Vehicle required'),
  body('pickupLocation').notEmpty().withMessage('Pickup location required'),
  body('dropoffLocation').notEmpty().withMessage('Drop-off location required'),
  body('pickupDate').notEmpty().withMessage('Pickup date required'),
  body('pickupTime').notEmpty().withMessage('Pickup time required'),
  body('paymentMethod').isIn(['card','cash','zelle']).withMessage('Invalid payment method'),
  body('firstName').notEmpty().withMessage('First name required'),
  body('lastName').notEmpty().withMessage('Last name required'),
  body('phone').notEmpty().withMessage('Phone required'),
  body('email').isEmail().withMessage('Valid email required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const {
      serviceType, vehicle, pickupLocation, dropoffLocation,
      pickupDate, pickupTime, passengers, luggageCount,
      airport, region, flightNumber, stops, accessible,
      eventType, hoursNeeded, notes, paymentMethod,
      firstName, lastName, phone, email
    } = req.body;

    // Calculate price
    const hrs = hoursNeeded ? parseFloat(hoursNeeded) : 2;
    const pricing = calcPrice(serviceType, vehicle, airport, region, hrs);

    // Build booking object
    const bookingData = {
      serviceType,
      vehicle,
      pickupLocation,
      dropoffLocation,
      pickupDate: new Date(pickupDate),
      pickupTime,
      passengers:   passengers || 1,
      luggageCount: luggageCount || 0,
      accessible:   accessible || false,
      airport, flightNumber,
      stops:        stops || [],
      eventType, hoursNeeded, notes,
      paymentMethod,
      baseRate:    pricing.base,
      taxAmount:   pricing.tax,
      totalAmount: pricing.total,
      paymentStatus: paymentMethod === 'card' ? 'pending' : 'pending',
      status: 'pending',
      guestInfo: { firstName, lastName, email, phone }
    };

    // Attach user if logged in
    if (req.user) bookingData.user = req.user._id;

    const booking = await Booking.create(bookingData);
    const clientInfo = { name: `${firstName} ${lastName}`, phone, email };

    // Send emails (non-blocking)
    emailSvc.sendBookingConfirmation(booking, email).catch(console.error);
    emailSvc.sendAdminNewBooking(booking, clientInfo).catch(console.error);

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      booking: {
        _id:             booking._id,
        referenceNumber: booking.referenceNumber,
        status:          booking.status,
        vehicle:         booking.vehicle,
        pickupDate:      booking.pickupDate,
        pickupTime:      booking.pickupTime,
        totalAmount:     booking.totalAmount,
        paymentMethod:   booking.paymentMethod,
        paymentStatus:   booking.paymentStatus
      }
    });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ success: false, message: 'Booking failed. Please try again.' });
  }
});

// ─── GET MY BOOKINGS ─────────────────────────────────
// GET /api/bookings/my
router.get('/my', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .select('-__v');
    res.json({ success: true, count: bookings.length, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch bookings.' });
  }
});

// ─── GET SINGLE BOOKING ──────────────────────────────
// GET /api/bookings/:ref
router.get('/:ref', optionalAuth, async (req, res) => {
  try {
    const booking = await Booking.findOne({ referenceNumber: req.params.ref.toUpperCase() });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

    // Only owner or admin can view
    const isOwner = req.user && (
      booking.user?.toString() === req.user._id.toString() ||
      booking.guestInfo?.email === req.user.email
    );
    const isAdmin = req.user?.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch booking.' });
  }
});

// ─── CANCEL BOOKING ──────────────────────────────────
// PATCH /api/bookings/:ref/cancel
router.patch('/:ref/cancel', optionalAuth, async (req, res) => {
  try {
    const booking = await Booking.findOne({ referenceNumber: req.params.ref.toUpperCase() });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });

    if (['cancelled','completed'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: `Cannot cancel a ${booking.status} booking.` });
    }

    // 30% fee if within 24 hours
    const hoursUntilPickup = (new Date(booking.pickupDate) - Date.now()) / (1000 * 60 * 60);
    const fee = hoursUntilPickup < 24 ? Math.round(booking.totalAmount * 0.30) : 0;

    booking.status          = 'cancelled';
    booking.cancelledAt     = Date.now();
    booking.cancellationFee = fee;
    await booking.save();

    // Send cancellation email
    const recipientEmail = booking.guestInfo?.email || req.user?.email;
    if (recipientEmail) {
      emailSvc.sendCancellationEmail(booking, recipientEmail, fee).catch(console.error);
    }

    res.json({
      success: true,
      message: fee > 0
        ? `Booking cancelled. A $${fee} cancellation fee applies (within 24 hours).`
        : 'Booking cancelled successfully. No cancellation fee.',
      cancellationFee: fee
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Cancellation failed.' });
  }
});

// ─── PRICE CALCULATOR ────────────────────────────────
// POST /api/bookings/calculate-price
router.post('/calculate-price', (req, res) => {
  try {
    const { serviceType, vehicle, airport, region, hours } = req.body;
    if (!vehicle || !VEHICLE_RATES[vehicle]) {
      return res.status(400).json({ success: false, message: 'Invalid vehicle.' });
    }
    const pricing = calcPrice(serviceType, vehicle, airport, region, hours);
    res.json({ success: true, pricing });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Price calculation failed.' });
  }
});

module.exports = router;
