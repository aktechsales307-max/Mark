// ═══════════════════════════════════════════════════
// EMAIL SERVICE — All Templates
// ═══════════════════════════════════════════════════
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ─── BASE TEMPLATE ───
const baseHtml = (content) => `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<style>
  body { margin:0; padding:0; background:#f5f5f0; font-family: 'Segoe UI', Arial, sans-serif; }
  .wrap { max-width:600px; margin:32px auto; background:#0e0e12; border-radius:10px; overflow:hidden; }
  .header { background:#0e0e12; padding:28px 32px; border-bottom:1px solid rgba(200,168,75,0.2); text-align:center; }
  .logo { font-size:22px; font-weight:700; color:#c8a84b; letter-spacing:0.12em; }
  .logo span { color:#f5eedd; font-weight:300; }
  .body { padding:32px; color:#f5eedd; }
  h2 { color:#c8a84b; font-size:20px; margin:0 0 16px; font-weight:400; }
  p { color:rgba(245,238,221,0.75); line-height:1.75; margin:0 0 12px; font-size:14px; }
  .box { background:#141418; border:1px solid rgba(200,168,75,0.15); border-radius:8px; padding:20px 24px; margin:20px 0; }
  .row { display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid rgba(200,168,75,0.08); font-size:13px; }
  .row:last-child { border-bottom:none; }
  .row .lbl { color:rgba(245,238,221,0.45); }
  .row .val { color:#f5eedd; font-weight:500; }
  .total-row { display:flex; justify-content:space-between; padding:12px 0 0; font-size:16px; }
  .total-row .lbl { color:rgba(245,238,221,0.6); }
  .total-row .val { color:#c8a84b; font-weight:700; }
  .btn { display:inline-block; background:#c8a84b; color:#0e0e12; padding:13px 28px; border-radius:4px; text-decoration:none; font-weight:700; font-size:13px; letter-spacing:0.1em; text-transform:uppercase; margin:16px 0; }
  .ref { text-align:center; background:rgba(200,168,75,0.08); border:1px solid rgba(200,168,75,0.2); border-radius:6px; padding:16px; margin:20px 0; }
  .ref-lbl { font-size:11px; letter-spacing:0.18em; text-transform:uppercase; color:rgba(245,238,221,0.4); margin-bottom:6px; }
  .ref-num { font-size:26px; color:#f5eedd; font-weight:700; letter-spacing:0.08em; }
  .footer { background:#08080b; padding:20px 32px; text-align:center; border-top:1px solid rgba(200,168,75,0.1); }
  .footer p { font-size:12px; color:rgba(245,238,221,0.3); margin:4px 0; }
  .footer a { color:#c8a84b; text-decoration:none; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="logo">MARKIS <span>LIMO LLC</span></div>
    <div style="font-size:11px;color:rgba(245,238,221,0.4);margin-top:6px;letter-spacing:0.14em;text-transform:uppercase">Connecticut's Premier Chauffeur Service</div>
  </div>
  <div class="body">${content}</div>
  <div class="footer">
    <p>📞 <a href="tel:+12032122207">203-212-2207</a> &nbsp;|&nbsp; <a href="mailto:markislimousine@gmail.com">markislimousine@gmail.com</a></p>
    <p>681 Third Ave, West Haven, CT 06516</p>
    <p style="margin-top:10px">© 2025 Markis Limo LLC. All rights reserved.</p>
  </div>
</div>
</body>
</html>`;

// ─── SEND HELPER ───
const send = async ({ to, subject, html }) => {
  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to, subject, html
  });
};

// ─── 1. BOOKING CONFIRMATION → CLIENT ───
exports.sendBookingConfirmation = async (booking, recipientEmail) => {
  const content = `
    <h2>Your Booking is Confirmed! ✓</h2>
    <p>Thank you for choosing Markis Limo LLC. Your ride has been successfully booked and we will contact you shortly to confirm all details.</p>
    <div class="ref">
      <div class="ref-lbl">Booking Reference</div>
      <div class="ref-num">${booking.referenceNumber}</div>
    </div>
    <div class="box">
      <div class="row"><span class="lbl">Service</span><span class="val">${booking.serviceType.replace('_',' ').toUpperCase()}</span></div>
      <div class="row"><span class="lbl">Vehicle</span><span class="val">${booking.vehicle}</span></div>
      <div class="row"><span class="lbl">Pickup Date</span><span class="val">${new Date(booking.pickupDate).toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</span></div>
      <div class="row"><span class="lbl">Pickup Time</span><span class="val">${booking.pickupTime}</span></div>
      <div class="row"><span class="lbl">From</span><span class="val">${booking.pickupLocation}</span></div>
      <div class="row"><span class="lbl">To</span><span class="val">${booking.dropoffLocation}</span></div>
      ${booking.flightNumber ? `<div class="row"><span class="lbl">Flight #</span><span class="val">${booking.flightNumber}</span></div>` : ''}
      <div class="row"><span class="lbl">Passengers</span><span class="val">${booking.passengers}</span></div>
      <div class="row"><span class="lbl">Payment Method</span><span class="val">${booking.paymentMethod.toUpperCase()}</span></div>
      <div class="total-row"><span class="lbl">Total Amount</span><span class="val">$${booking.totalAmount}</span></div>
    </div>
    <p>Our team will call you at the number you provided to confirm. If you have any questions, please call us at <strong>203-212-2207</strong> or email <strong>markislimousine@gmail.com</strong></p>
    <p style="color:rgba(245,238,221,0.4);font-size:12px;margin-top:20px">Cancellation Policy: Cancellations within 24 hours will incur a 30% fee. Reference your booking number when contacting us.</p>
  `;
  await send({ to: recipientEmail, subject: `Booking Confirmed — ${booking.referenceNumber} | Markis Limo LLC`, html: baseHtml(content) });
};

// ─── 2. NEW BOOKING ALERT → ADMIN ───
exports.sendAdminNewBooking = async (booking, clientInfo) => {
  const content = `
    <h2>🚗 New Booking Received</h2>
    <p>A new booking has been submitted and requires confirmation.</p>
    <div class="ref">
      <div class="ref-lbl">Reference</div>
      <div class="ref-num">${booking.referenceNumber}</div>
    </div>
    <div class="box">
      <div class="row"><span class="lbl">Client Name</span><span class="val">${clientInfo.name}</span></div>
      <div class="row"><span class="lbl">Phone</span><span class="val">${clientInfo.phone}</span></div>
      <div class="row"><span class="lbl">Email</span><span class="val">${clientInfo.email}</span></div>
      <div class="row"><span class="lbl">Service</span><span class="val">${booking.serviceType.replace('_',' ').toUpperCase()}</span></div>
      <div class="row"><span class="lbl">Vehicle</span><span class="val">${booking.vehicle}</span></div>
      <div class="row"><span class="lbl">Date & Time</span><span class="val">${new Date(booking.pickupDate).toLocaleDateString()} at ${booking.pickupTime}</span></div>
      <div class="row"><span class="lbl">From</span><span class="val">${booking.pickupLocation}</span></div>
      <div class="row"><span class="lbl">To</span><span class="val">${booking.dropoffLocation}</span></div>
      <div class="row"><span class="lbl">Passengers</span><span class="val">${booking.passengers} pax / ${booking.luggageCount} bags</span></div>
      <div class="row"><span class="lbl">Payment</span><span class="val">${booking.paymentMethod.toUpperCase()} — $${booking.totalAmount}</span></div>
      <div class="row"><span class="lbl">Payment Status</span><span class="val">${booking.paymentStatus.toUpperCase()}</span></div>
      ${booking.notes ? `<div class="row"><span class="lbl">Notes</span><span class="val">${booking.notes}</span></div>` : ''}
    </div>
    <p><strong>ACTION REQUIRED:</strong> Call the client to confirm the booking.</p>
  `;
  await send({ to: process.env.ADMIN_EMAIL, subject: `🚗 NEW BOOKING ${booking.referenceNumber} — Action Required`, html: baseHtml(content) });
};

// ─── 3. QUOTE REQUEST → ADMIN ───
exports.sendAdminNewQuote = async (quote) => {
  const content = `
    <h2>📋 New Quote Request</h2>
    <div class="box">
      <div class="row"><span class="lbl">Name</span><span class="val">${quote.name || 'Not provided'}</span></div>
      <div class="row"><span class="lbl">Phone</span><span class="val">${quote.phone}</span></div>
      <div class="row"><span class="lbl">Email</span><span class="val">${quote.email || 'Not provided'}</span></div>
      <div class="row"><span class="lbl">Service</span><span class="val">${quote.serviceType || 'Not specified'}</span></div>
      <div class="row"><span class="lbl">Date</span><span class="val">${quote.date || 'Flexible'}</span></div>
      <div class="row"><span class="lbl">Passengers</span><span class="val">${quote.passengers || 'Not specified'}</span></div>
      <div class="row"><span class="lbl">Source</span><span class="val">${quote.source}</span></div>
      ${quote.notes ? `<div class="row"><span class="lbl">Notes</span><span class="val">${quote.notes}</span></div>` : ''}
    </div>
    <p>Call <strong>${quote.phone}</strong> as soon as possible to convert this lead.</p>
  `;
  await send({ to: process.env.ADMIN_EMAIL, subject: `📋 New Quote Request — ${quote.phone}`, html: baseHtml(content) });
};

// ─── 4. PAYMENT CONFIRMATION ───
exports.sendPaymentConfirmation = async (booking, recipientEmail) => {
  const content = `
    <h2>Payment Received ✓</h2>
    <p>Your payment of <strong style="color:#c8a84b">$${booking.totalAmount}</strong> has been successfully processed for booking <strong>${booking.referenceNumber}</strong>.</p>
    <div class="box">
      <div class="row"><span class="lbl">Amount Paid</span><span class="val">$${booking.totalAmount}</span></div>
      <div class="row"><span class="lbl">Payment Method</span><span class="val">Credit/Debit Card</span></div>
      <div class="row"><span class="lbl">Date</span><span class="val">${new Date().toLocaleDateString()}</span></div>
      <div class="row"><span class="lbl">Booking Ref</span><span class="val">${booking.referenceNumber}</span></div>
    </div>
    <p>Your ride is confirmed. See you on ${new Date(booking.pickupDate).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})} at ${booking.pickupTime}.</p>
  `;
  await send({ to: recipientEmail, subject: `Payment Confirmed — $${booking.totalAmount} | ${booking.referenceNumber}`, html: baseHtml(content) });
};

// ─── 5. WELCOME EMAIL ───
exports.sendWelcomeEmail = async (user) => {
  const content = `
    <h2>Welcome to Markis Limo LLC! 🎉</h2>
    <p>Hi <strong>${user.firstName}</strong>, your account has been created successfully.</p>
    <div class="box">
      <div class="row"><span class="lbl">Name</span><span class="val">${user.firstName} ${user.lastName}</span></div>
      <div class="row"><span class="lbl">Email</span><span class="val">${user.email}</span></div>
      <div class="row"><span class="lbl">Phone</span><span class="val">${user.phone}</span></div>
    </div>
    <p>With your account you can:</p>
    <p>✓ Book rides faster with saved details<br>✓ View and modify all your trips<br>✓ Access invoices and payment receipts<br>✓ Receive exclusive member offers</p>
    <a href="${process.env.FRONTEND_URL}" class="btn">Book Your First Ride</a>
  `;
  await send({ to: user.email, subject: 'Welcome to Markis Limo LLC!', html: baseHtml(content) });
};

// ─── 6. PASSWORD RESET ───
exports.sendPasswordReset = async (user, resetToken) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
  const content = `
    <h2>Reset Your Password</h2>
    <p>Hi ${user.firstName}, you requested a password reset for your Markis Limo account.</p>
    <p>Click the button below to reset your password. This link expires in <strong>1 hour</strong>.</p>
    <a href="${resetUrl}" class="btn">Reset My Password</a>
    <p style="margin-top:20px;font-size:12px;color:rgba(245,238,221,0.3)">If you did not request this, please ignore this email. Your password will not change.</p>
  `;
  await send({ to: user.email, subject: 'Password Reset — Markis Limo LLC', html: baseHtml(content) });
};

// ─── 7. BOOKING CANCELLATION ───
exports.sendCancellationEmail = async (booking, recipientEmail, fee) => {
  const content = `
    <h2>Booking Cancelled</h2>
    <p>Your booking <strong>${booking.referenceNumber}</strong> has been cancelled.</p>
    <div class="box">
      <div class="row"><span class="lbl">Reference</span><span class="val">${booking.referenceNumber}</span></div>
      <div class="row"><span class="lbl">Vehicle</span><span class="val">${booking.vehicle}</span></div>
      <div class="row"><span class="lbl">Original Date</span><span class="val">${new Date(booking.pickupDate).toLocaleDateString()}</span></div>
      ${fee ? `<div class="row"><span class="lbl">Cancellation Fee</span><span class="val" style="color:#ef4444">$${fee} (30%)</span></div>` : '<div class="row"><span class="lbl">Cancellation Fee</span><span class="val" style="color:#22c55e">None</span></div>'}
    </div>
    <p>If you have any questions about your cancellation, please call us at <strong>203-212-2207</strong>.</p>
  `;
  await send({ to: recipientEmail, subject: `Booking Cancelled — ${booking.referenceNumber}`, html: baseHtml(content) });
};
