// ═══════════════════════════════════════════════════
// PAYMENT ROUTES — /api/payments  (Stripe)
// ═══════════════════════════════════════════════════
const express  = require('express');
const stripe   = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Booking  = require('../models/Booking');
const emailSvc = require('../config/email');
const { protect, optionalAuth } = require('../middleware/auth');
const router   = express.Router();

// ─── CREATE STRIPE CHECKOUT SESSION ─────────────────
// POST /api/payments/create-session
router.post('/create-session', optionalAuth, async (req, res) => {
  try {
    const { bookingId, referenceNumber } = req.body;

    const booking = await Booking.findOne({
      $or: [
        { _id: bookingId },
        { referenceNumber: referenceNumber?.toUpperCase() }
      ]
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }
    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'This booking is already paid.' });
    }

    const clientEmail = booking.guestInfo?.email || req.user?.email;
    const clientName  = booking.guestInfo
      ? `${booking.guestInfo.firstName} ${booking.guestInfo.lastName}`
      : req.user?.fullName || 'Guest';

    // Create Stripe session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: clientEmail,
      metadata: {
        bookingId:       booking._id.toString(),
        referenceNumber: booking.referenceNumber
      },
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name:        `Markis Limo — ${booking.vehicle}`,
              description: `${booking.serviceType.replace('_',' ').toUpperCase()} | ${new Date(booking.pickupDate).toLocaleDateString()} at ${booking.pickupTime} | Ref: ${booking.referenceNumber}`,
              images: ['https://markislimollc.com/wp-content/uploads/2025/11/Markislimo_LLC-08-scaled-e1764963923171-926x1024.png']
            },
            unit_amount: Math.round(booking.baseRate * 100) // cents
          },
          quantity: 1
        },
        {
          price_data: {
            currency: 'usd',
            product_data: { name: 'Taxes & Service Fees (10%)' },
            unit_amount: Math.round(booking.taxAmount * 100)
          },
          quantity: 1
        }
      ],
      success_url: `${process.env.FRONTEND_URL}/booking-success?ref=${booking.referenceNumber}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${process.env.FRONTEND_URL}?booking_cancelled=true`,
    });

    // Save session ID
    booking.stripeSessionId = session.id;
    await booking.save();

    res.json({
      success:    true,
      sessionId:  session.id,
      sessionUrl: session.url  // redirect user here
    });
  } catch (err) {
    console.error('Stripe session error:', err);
    res.status(500).json({ success: false, message: 'Payment session creation failed.' });
  }
});

// ─── CREATE PAYMENT INTENT (for custom card UI) ──────
// POST /api/payments/create-intent
router.post('/create-intent', optionalAuth, async (req, res) => {
  try {
    const { bookingId, referenceNumber } = req.body;

    const booking = await Booking.findOne({
      $or: [
        { _id: bookingId },
        { referenceNumber: referenceNumber?.toUpperCase() }
      ]
    });

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    if (booking.paymentStatus === 'paid') return res.status(400).json({ success: false, message: 'Already paid.' });

    const intent = await stripe.paymentIntents.create({
      amount:   Math.round(booking.totalAmount * 100),
      currency: 'usd',
      metadata: {
        bookingId:       booking._id.toString(),
        referenceNumber: booking.referenceNumber
      },
      description: `Markis Limo — ${booking.vehicle} — Ref: ${booking.referenceNumber}`
    });

    booking.stripePaymentIntentId = intent.id;
    await booking.save();

    res.json({
      success:      true,
      clientSecret: intent.client_secret,
      amount:       booking.totalAmount
    });
  } catch (err) {
    console.error('Payment intent error:', err);
    res.status(500).json({ success: false, message: 'Payment intent creation failed.' });
  }
});

// ─── STRIPE WEBHOOK ──────────────────────────────────
// POST /api/payments/webhook
// (raw body — configured in server.js before json parser)
router.post('/webhook', async (req, res) => {
  const sig     = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature failed:', err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  try {
    switch (event.type) {

      // ── PAYMENT SUCCEEDED ──
      case 'payment_intent.succeeded': {
        const intent  = event.data.object;
        const booking = await Booking.findOne({ stripePaymentIntentId: intent.id });
        if (booking) {
          booking.paymentStatus = 'paid';
          booking.status        = 'confirmed';
          booking.paidAt        = Date.now();
          await booking.save();

          const recipientEmail = booking.guestInfo?.email;
          if (recipientEmail) {
            emailSvc.sendPaymentConfirmation(booking, recipientEmail).catch(console.error);
          }
          console.log(`✅ Payment confirmed: ${booking.referenceNumber}`);
        }
        break;
      }

      // ── CHECKOUT SESSION COMPLETED ──
      case 'checkout.session.completed': {
        const session = event.data.object;
        const booking = await Booking.findOne({ stripeSessionId: session.id });
        if (booking) {
          booking.paymentStatus = 'paid';
          booking.status        = 'confirmed';
          booking.paidAt        = Date.now();
          await booking.save();

          const recipientEmail = session.customer_email || booking.guestInfo?.email;
          if (recipientEmail) {
            emailSvc.sendPaymentConfirmation(booking, recipientEmail).catch(console.error);
          }
          console.log(`✅ Checkout completed: ${booking.referenceNumber}`);
        }
        break;
      }

      // ── PAYMENT FAILED ──
      case 'payment_intent.payment_failed': {
        const intent  = event.data.object;
        const booking = await Booking.findOne({ stripePaymentIntentId: intent.id });
        if (booking) {
          booking.paymentStatus = 'failed';
          await booking.save();
          console.log(`❌ Payment failed: ${booking.referenceNumber}`);
        }
        break;
      }

      // ── REFUND ──
      case 'charge.refunded': {
        const charge  = event.data.object;
        const booking = await Booking.findOne({ stripePaymentIntentId: charge.payment_intent });
        if (booking) {
          booking.paymentStatus = 'refunded';
          await booking.save();
          console.log(`↩ Refunded: ${booking.referenceNumber}`);
        }
        break;
      }

      default:
        console.log(`Unhandled webhook event: ${event.type}`);
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Webhook handler error:', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// ─── GET PAYMENT STATUS ──────────────────────────────
// GET /api/payments/status/:referenceNumber
router.get('/status/:ref', optionalAuth, async (req, res) => {
  try {
    const booking = await Booking.findOne({ referenceNumber: req.params.ref.toUpperCase() })
      .select('referenceNumber paymentStatus status totalAmount paidAt');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Could not fetch payment status.' });
  }
});

module.exports = router;
