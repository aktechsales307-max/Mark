// ═══════════════════════════════════════════════════
// MARKIS LIMO LLC — MAIN SERVER
// ═══════════════════════════════════════════════════
require('dotenv').config();
const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');

const authRoutes    = require('./routes/auth');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payments');
const quoteRoutes   = require('./routes/quotes');
const adminRoutes   = require('./routes/admin');

const app = express();

// ─── SECURITY MIDDLEWARE ───
app.use(helmet());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://127.0.0.1:5500',   // Live Server
    'http://localhost:5500'
  ],
  credentials: true
}));

// ─── STRIPE WEBHOOK (raw body needed BEFORE json parser) ───
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// ─── BODY PARSER ───
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ─── RATE LIMITING ───
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 100,
  message: { success: false, message: 'Too many requests, please try again later.' }
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' }
});
app.use('/api', limiter);
app.use('/api/auth/login',    authLimiter);
app.use('/api/auth/register', authLimiter);

// ─── MONGODB CONNECTION ───
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => { console.error('❌ MongoDB error:', err); process.exit(1); });

// ─── ROUTES ───
app.use('/api/auth',     authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/quotes',   quoteRoutes);
app.use('/api/admin',    adminRoutes);

// ─── HEALTH CHECK ───
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Markis Limo API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// ─── 404 HANDLER ───
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ─── GLOBAL ERROR HANDLER ───
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

// ─── START ───
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Markis Limo API running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
});
