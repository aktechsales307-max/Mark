// ═══════════════════════════════════════════════════
// QUOTE ROUTES — /api/quotes  (Lead Generation)
// ═══════════════════════════════════════════════════
const express  = require('express');
const { body, validationResult } = require('express-validator');
const Quote    = require('../models/Quote');
const emailSvc = require('../config/email');
const { protect, adminOnly } = require('../middleware/auth');
const router   = express.Router();

// ─── SUBMIT QUICK QUOTE ──────────────────────────────
// POST /api/quotes
router.post('/', [
  body('phone').notEmpty().withMessage('Phone number is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, email, phone, serviceType, date, passengers, notes, source } = req.body;

    const quote = await Quote.create({
      name, email, phone, serviceType, date, passengers, notes,
      source: source || 'hero_form'
    });

    // Alert admin (non-blocking)
    emailSvc.sendAdminNewQuote(quote).catch(console.error);

    res.status(201).json({
      success: true,
      message: 'Quote request received! We will contact you shortly.',
      quoteId: quote._id
    });
  } catch (err) {
    console.error('Quote error:', err);
    res.status(500).json({ success: false, message: 'Quote submission failed. Please call us directly.' });
  }
});

// ─── GET ALL QUOTES (admin only) ─────────────────────
// GET /api/quotes
router.get('/', protect, adminOnly, async (req, res) => {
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

// ─── UPDATE QUOTE STATUS (admin) ─────────────────────
// PATCH /api/quotes/:id
router.patch('/:id', protect, adminOnly, async (req, res) => {
  try {
    const quote = await Quote.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, adminNotes: req.body.adminNotes },
      { new: true }
    );
    if (!quote) return res.status(404).json({ success: false, message: 'Quote not found.' });
    res.json({ success: true, quote });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Update failed.' });
  }
});

module.exports = router;
