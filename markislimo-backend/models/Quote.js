// ═══════════════════════════════════════════════════
// QUOTE MODEL (Lead Generation)
// ═══════════════════════════════════════════════════
const mongoose = require('mongoose');

const quoteSchema = new mongoose.Schema({
  name:        { type: String, trim: true },
  email:       { type: String, trim: true },
  phone:       { type: String, required: true, trim: true },
  serviceType: String,
  date:        String,
  passengers:  String,
  notes:       String,
  source:      { type: String, default: 'hero_form' }, // hero_form | quote_section | fleet_card

  status: {
    type: String,
    enum: ['new','contacted','converted','lost'],
    default: 'new'
  },
  adminNotes: String,
  createdAt:  { type: Date, default: Date.now }
});

module.exports = mongoose.model('Quote', quoteSchema);
