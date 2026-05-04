# 🚗 Markis Limo LLC — Backend API

Complete Node.js backend for markislimollc.com with real payments, bookings, auth & emails.

---

## 📁 Project Structure

```
markislimo-backend/
├── server.js              ← Main entry point
├── package.json
├── .env.example           ← Copy to .env and fill values
├── routes/
│   ├── auth.js            ← Register, Login, Forgot Password
│   ├── bookings.js        ← Create/Get/Cancel bookings
│   ├── payments.js        ← Stripe checkout & webhooks
│   ├── quotes.js          ← Lead generation
│   └── admin.js           ← Admin dashboard APIs
├── models/
│   ├── User.js            ← User schema (bcrypt passwords)
│   ├── Booking.js         ← Booking schema
│   └── Quote.js           ← Quote/lead schema
├── middleware/
│   └── auth.js            ← JWT verification
└── config/
    └── email.js           ← All email templates (nodemailer)
```

---

## ⚙️ Setup — Step by Step

### Step 1: Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2: Install dependencies
```bash
cd markislimo-backend
npm install
```

### Step 3: Setup MongoDB (FREE)
1. Go to https://cloud.mongodb.com
2. Create free account → New Project → Free Cluster (M0)
3. Database Access → Add user (username + password)
4. Network Access → Add IP → Allow from anywhere (0.0.0.0/0)
5. Clusters → Connect → "Connect your application"
6. Copy the connection string

### Step 4: Setup Stripe (FREE test mode)
1. Go to https://dashboard.stripe.com
2. Create account (free)
3. Developers → API Keys → Copy Secret Key & Publishable Key
4. For webhooks: Developers → Webhooks → Add endpoint
   - URL: https://your-domain.com/api/payments/webhook
   - Events: payment_intent.succeeded, checkout.session.completed, charge.refunded
5. Copy Webhook Signing Secret

### Step 5: Setup Gmail (for emails)
1. Go to Google Account → Security
2. Enable 2-Factor Authentication
3. App Passwords → Select "Mail" → Generate
4. Copy the 16-character password

### Step 6: Create .env file
```bash
cp .env.example .env
```
Fill in all values in .env:
```env
PORT=5000
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/markislimo
JWT_SECRET=any_long_random_string_here_minimum_32_chars
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxx
EMAIL_USER=markislimousine@gmail.com
EMAIL_PASS=xxxx_xxxx_xxxx_xxxx   ← Gmail App Password
FRONTEND_URL=http://localhost:5500
ADMIN_EMAIL=markislimousine@gmail.com
```

### Step 7: Run the server
```bash
# Development (auto-restart on changes)
npm run dev

# Production
npm start
```

Server runs on: http://localhost:5000

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Login |
| GET  | /api/auth/me | Get current user |
| POST | /api/auth/forgot-password | Send reset email |
| POST | /api/auth/reset-password | Reset password |
| PATCH| /api/auth/update-profile | Update name/phone |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/bookings | Create booking |
| GET  | /api/bookings/my | My bookings (auth) |
| GET  | /api/bookings/:ref | Get booking by ref |
| PATCH| /api/bookings/:ref/cancel | Cancel booking |
| POST | /api/bookings/calculate-price | Get price estimate |

### Payments (Stripe)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/payments/create-session | Stripe checkout page |
| POST | /api/payments/create-intent | Custom card payment |
| POST | /api/payments/webhook | Stripe webhook |
| GET  | /api/payments/status/:ref | Payment status |

### Quotes (Leads)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/quotes | Submit quote request |
| GET  | /api/quotes | Get all quotes (admin) |
| PATCH| /api/quotes/:id | Update quote status (admin) |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/admin/stats | Dashboard stats |
| GET | /api/admin/bookings | All bookings |
| PATCH| /api/admin/bookings/:id | Update booking |
| GET | /api/admin/users | All users |
| GET | /api/admin/quotes | All quote leads |
| GET | /api/admin/upcoming | Next 48hr bookings |

---

## 🚀 Deploy to Production (FREE)

### Option A: Railway (Easiest — recommended)
1. Go to https://railway.app
2. Connect GitHub → Upload this folder
3. Add Environment Variables (copy from .env)
4. Deploy — gets a live URL automatically
5. Free tier: $5 credit/month (enough for small traffic)

### Option B: Render (Also free)
1. Go to https://render.com
2. New → Web Service → Connect repo
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add env variables
6. Free tier spins down after inactivity (use paid for production)

### Option C: VPS (Most control)
1. Get VPS from DigitalOcean/Linode ($4-6/month)
2. Install Node.js + PM2
3. Upload files via SSH/FTP
4. Run: `pm2 start server.js --name markislimo`
5. Setup Nginx reverse proxy

---

## 🔗 Connect Frontend to Backend

In your `markislimo-complete.html`, update API calls:

```javascript
const API = 'https://your-backend-url.railway.app/api';

// Example: Submit booking
async function submitBooking() {
  const res = await fetch(`${API}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...bookingData })
  });
  const data = await res.json();
  if (data.success) {
    // Redirect to Stripe
    const payment = await fetch(`${API}/payments/create-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referenceNumber: data.booking.referenceNumber })
    });
    const pdata = await payment.json();
    window.location.href = pdata.sessionUrl; // → Stripe checkout
  }
}
```

---

## 📧 Email Templates Included

- ✅ Booking Confirmation (client)
- ✅ New Booking Alert (admin)
- ✅ Payment Receipt (client)
- ✅ Quote/Lead Notification (admin)
- ✅ Welcome Email (new user)
- ✅ Password Reset
- ✅ Cancellation Confirmation

---

## 🔐 Security Features
- JWT authentication (7-day tokens)
- bcrypt password hashing (12 rounds)
- Rate limiting (100 req/15min, 10 login attempts/15min)
- Helmet.js security headers
- CORS protection
- Stripe webhook signature verification
- Input validation on all routes

---

## 📞 Support
**Markis Limo LLC**
📞 203-212-2207
✉ markislimousine@gmail.com
