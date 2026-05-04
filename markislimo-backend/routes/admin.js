// ═══════════════════════════════════════════════════
// ADMIN ROUTES — /api/admin
// ═══════════════════════════════════════════════════
const express  = require('express');
const Booking  = require('../models/Booking');
const User     = require('../models/User');
const Quote    = require('../models/Quote');
const emailSvc = require('../config/email');
const { protect, adminOnly } = require('../middleware/auth');
const router   = express.Router();

// All admin routes require auth + admin role
router.use(protect, adminOnly);

// ─── DASHBOARD STATS ────────────────────────────────
// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [
      totalBookings, pendingBookings, confirmedBookings, completedBookings,
      totalUsers, newQuotes,
      revenueResult
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: 'confirmed' }),
      Booking.countDocuments({ status: 'completed' }),
      User.countDocuments({ role: 'user' }),
      Quote.countDocuments({ status: 'new' }),
      Booking.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ])
    ]);

    const totalRevenue = revenueResult[0]?.total || 0;

    // Last 7 days bookings
    const last7Days = await Booking.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },
      { $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
        revenue: { $sum: '$totalAmount' }
      }},
      { $sort: { _id: 1 } }
    ]);

    // Vehicle popularity
    const vehicleStats = await Booking.aggregate([
      { $group: { _id: '$vehicle', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { count: -1 } }
    ]);

    // Service type breakdown
    const serviceStats = await Booking.aggregate([
      { $group: { _id: '$serviceType', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      stats: {
        bookings: { total: totalBookings, pending: pendingBookings, confirmed: confirmedBookings, completed: completedBookings },
        totalUsers,
        newQuotes,
        totalRevenue,
        last7Days,
        vehicleStats,
        serviceStats
      }
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ success: false, message: 'Could not fetch stats.' });
  }
});

// ─── GET ALL BOOKINGS ────────────────────────────────
// GET /api/admin/bookings
router.get('/bookings', async (req, res) => {
  try {
    const { status, paymentStatus, page = 1, limit = 20, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (search) {
      filter.$or = [
        { referenceNumber: new RegExp(search, 'i') },
        { 'guestInfo.email': new RegExp(search, 'i') },
        { 'guestInfo.phone': new RegExp(search, 'i') },
        { 'guestInfo.firstName': new RegExp(search, 'i') }
      ];
    }

    const bookings = await Booking.find(filter)
      .populate('user', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-__v');

    const total = await Booking.countDocuments(filter);

    res.json({
      success: true,
      bookings,
      total,
      page: +page,
      pages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch bookings.' });
  }
});

// ─── UPDATE BOOKING STATUS ───────────────────────────
// PATCH /api/admin/bookings/:id
router.patch('/bookings/:id', async (req, res) => {
  try {
    const { status, chauffeurNotes, adminNotes, paymentStatus } = req.body;
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status, chauffeurNotes, adminNotes, paymentStatus, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Update failed.' });
  }
});

// ─── GET ALL USERS ───────────────────────────────────
// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const filter = { role: 'user' };
    if (search) {
      filter.$or = [
        { email: new RegExp(search, 'i') },
        { firstName: new RegExp(search, 'i') },
        { lastName: new RegExp(search, 'i') },
        { phone: new RegExp(search, 'i') }
      ];
    }
    const users = await User.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-password -__v');
    const total = await User.countDocuments(filter);
    res.json({ success: true, users, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch users.' });
  }
});

// ─── GET ALL QUOTES ──────────────────────────────────
// GET /api/admin/quotes
router.get('/quotes', async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = status ? { status } : {};
    const quotes = await Quote.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    const total = await Quote.countDocuments(filter);
    res.json({ success: true, quotes, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch quotes.' });
  }
});

// ─── MAKE ADMIN ──────────────────────────────────────
// PATCH /api/admin/users/:id/make-admin
router.patch('/users/:id/make-admin', async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: 'admin' }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, message: `${user.fullName} is now an admin.`, user });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to update role.' });
  }
});

// ─── UPCOMING BOOKINGS (next 48 hours) ───────────────
// GET /api/admin/upcoming
router.get('/upcoming', async (req, res) => {
  try {
    const now    = new Date();
    const in48hr = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const bookings = await Booking.find({
      pickupDate: { $gte: now, $lte: in48hr },
      status: { $in: ['pending','confirmed'] }
    })
    .populate('user', 'firstName lastName phone email')
    .sort({ pickupDate: 1 });
    res.json({ success: true, count: bookings.length, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch upcoming bookings.' });
  }
});

module.exports = router;
