// ═══════════════════════════════════════════════════
// USER MODEL
// ═══════════════════════════════════════════════════
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  firstName:  { type: String, required: true, trim: true },
  lastName:   { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone:      { type: String, required: true, trim: true },
  password:   { type: String, required: true, minlength: 6, select: false },
  role:       { type: String, enum: ['user', 'admin'], default: 'user' },

  // Stripe customer ID (for saved cards)
  stripeCustomerId: { type: String },

  // Saved addresses
  savedAddresses: [{
    label:   String,
    address: String
  }],

  isVerified:       { type: Boolean, default: false },
  verifyToken:      String,
  resetToken:       String,
  resetTokenExpiry: Date,

  lastLogin: Date,
  createdAt: { type: Date, default: Date.now }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Virtual: full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

module.exports = mongoose.model('User', userSchema);
