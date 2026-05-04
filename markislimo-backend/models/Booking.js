// ═══════════════════════════════════════════════════
// BOOKING MODEL
// ═══════════════════════════════════════════════════
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  // Reference number like ML-AB12C
  referenceNumber: {
    type: String,
    unique: true,
    default: () => 'ML-' + Math.random().toString(36).substring(2,7).toUpperCase()
  },

  // Who booked
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  guestInfo: {
    firstName: String,
    lastName:  String,
    email:     String,
    phone:     String
  },

  // Ride details
  serviceType: {
    type: String,
    enum: ['airport_from','airport_to','hourly','point','event','corporate','medical'],
    required: true
  },
  vehicle: {
    type: String,
    enum: ['Chevrolet Suburban','Lincoln Navigator','Ford Explorer'],
    required: true
  },

  // Locations
  pickupLocation:  { type: String, required: true },
  dropoffLocation: { type: String, required: true },
  stops:           [String],
  airport:         String,
  flightNumber:    String,

  // Date & time
  pickupDate: { type: Date, required: true },
  pickupTime: { type: String, required: true },

  // Passengers
  passengers:   { type: Number, default: 1 },
  luggageCount: { type: Number, default: 0 },
  accessible:   { type: Boolean, default: false },

  // Event specific
  eventType:   String,
  hoursNeeded: String,
  notes:       String,

  // Pricing
  baseRate:  { type: Number, required: true },
  taxAmount: { type: Number, required: true },
  totalAmount: { type: Number, required: true },

  // Payment
  paymentMethod: {
    type: String,
    enum: ['card','cash','zelle'],
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending','paid','refunded','failed'],
    default: 'pending'
  },
  stripePaymentIntentId: String,
  stripeSessionId:       String,
  paidAt: Date,

  // Booking status
  status: {
    type: String,
    enum: ['pending','confirmed','assigned','in_progress','completed','cancelled'],
    default: 'pending'
  },

  // Admin notes
  chauffeurNotes: String,
  adminNotes:     String,

  cancelledAt:     Date,
  cancellationFee: Number,

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

bookingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
