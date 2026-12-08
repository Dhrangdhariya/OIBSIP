<<<<<<< HEAD
# Calculator App

A simple and responsive calculator built using HTML, CSS, and JavaScript. It performs basic mathematical operations through an easy-to-use interface.

## Features

- Addition, subtraction, multiplication, and division
- Decimal number support
- Clear (AC) and backspace functionality
- Supports continuous calculations
- Handles division by zero
- Responsive layout for different screen sizes

## Technologies Used

- **HTML5** – Structure of the calculator
- **CSS3** – Styling and button layout using CSS Grid
- **JavaScript** – Calculator logic and button interactions

## How to Run

1. Download or extract the project files.
2. Open the project folder.
3. Open `index.html` in any modern web browser.
4. The calculator is ready to use.

## Project Purpose

This project was created to practice basic web development concepts, including HTML structure, CSS styling, JavaScript functions, and event handling.
=======
# OIBSIP
Internship

# 🍕 Pizza Place

A full-stack pizza ordering app with a custom pizza builder, real payments
(Razorpay, test mode), live order tracking, and a proper admin side for
managing inventory and orders. Built as a MERN-ish stack project — React on
the frontend, Node/Express + MongoDB on the backend.

This isn't a toy "add to cart, checkout" demo. There's email verification,
password reset, an actual inventory system that decrements stock per order
and emails someone when things run low, and an admin panel that's completely
separate from the user side — separate login, separate session, the whole
thing.

If you just want to run it, skip to [Getting started](#getting-started). If
you want the backstory on _why_ things are built the way they are, keep
reading.

---

## What's actually in here

**User side**

- Register / log in, with real email verification (not a fake "click to
  verify" — an actual token-based flow with expiry)
- Forgot password / reset password via email link
- A dashboard of ready-made pizzas, each with a photo, and a "Dips & Sides"
  section for the things people actually add on
- A 6-step custom pizza builder: base → sauce → cheese → vegetables → dip →
  review, with the price recalculated server-side at every step (the
  frontend never gets to just make up a number)
- A real multi-item cart, not a "buy this one pizza right now" button
- Razorpay checkout in test mode — same signature verification flow you'd
  use in production, just pointed at test API keys
- Order tracking that actually updates: **Order Received → In Kitchen →
  Sent to Delivery**, polled every few seconds so you see it move without
  refreshing

**Admin side**

- Its own login at `/admin/login` — not linked from anywhere a regular user
  would see, and backed by a completely separate account type. There's no
  signup form for admins; they only get created by someone running a script
  on the server
- Inventory dashboard: every base, sauce, cheese, vegetable, and dip, with
  current stock and the ability to edit stock/price/threshold right there
  in the table
- Stock drops automatically the moment a payment is confirmed on an order
- A low-stock email alert that runs on a cron schedule (default every 30
  min) and won't spam you — once it's told you cheese is running low, it
  stays quiet about that item until you restock it
- An order queue where you can see every order that's come in and bump its
  status forward one step at a time (no skipping steps, no going backwards)

## Tech stack

- **Frontend:** React 18 + Vite, React Router, plain CSS (no Tailwind/MUI —
  wanted full control over how it looked)
- **Backend:** Node.js + Express
- **Database:** MongoDB + Mongoose
- **Payments:** Razorpay (test mode)
- **Email:** Nodemailer over SMTP (works with Gmail, Mailtrap, whatever you
  point it at)
- **Scheduled jobs:** node-cron for the low-stock check

## Project layout

```
pizza-delivery-app/
├── backend/
│   └── src/
│       ├── config/        # MongoDB connection
│       ├── models/        # User, InventoryItem, PizzaVariety, Order
│       ├── controllers/    # the actual route logic, grouped by feature
│       ├── routes/         # just wires controllers to URLs
│       ├── middleware/     # auth guard, error handler
│       ├── jobs/           # the low-stock cron
│       └── utils/          # pricing logic, email sending, seed scripts, etc.
└── frontend/
    └── src/
        ├── pages/          # one file per route, admin pages in pages/admin/
        ├── components/     # shared bits (navbar, status stepper, toasts)
        ├── context/        # auth state, admin auth state, cart - each isolated
        └── api/            # axios clients + the Razorpay checkout helper
```

Nothing clever going on with the structure — controllers hold the logic,
routes just point URLs at them, models are just Mongoose schemas. If you've
touched Express before you'll find your way around in about two minutes.

## Getting started

You'll need:

- Node 18+
- A MongoDB instance (local, or a free Atlas cluster)
- An SMTP account for sending mail (Gmail with an app password works fine,
  so does Mailtrap if you just want to see emails without really sending them)
- A Razorpay account in **test mode** (no real business verification needed
  for test keys — just sign up and grab them from the dashboard)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# now go fill in .env - see below for what each thing is
npm run dev
```

That starts the API on `http://localhost:5000`. Before you do anything else,
run these two one-time scripts:

```bash
npm run seed:admin   # creates the admin account from ADMIN_SEED_EMAIL/PASSWORD in .env
npm run seed:menu    # populates bases, sauces, cheeses, vegetables, dips, and preset pizzas
```

**Don't skip `seed:menu`.** If your dashboard shows no pizzas, this is almost
always why — the menu doesn't exist until you seed it. It's also safe to
re-run any time you change prices in `seedMenu.js`; it'll update prices on
existing items but won't touch stock you've since adjusted through the admin
panel.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env   # points at your backend, defaults to localhost:5000/api
npm run dev
```

Opens at `http://localhost:5173`. Register a user account through the normal
flow, and log into the admin panel separately at `/admin/login` using
whatever you set as `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD`.

### Environment variables that actually matter

Everything's documented inline in `.env.example`, but the ones people
usually get stuck on:

| Variable                                   | What it's for                                                                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `MONGO_URI`                                | Your MongoDB connection string                                                                                                                               |
| `JWT_SECRET`                               | Make this long and random, not "secret123"                                                                                                                   |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS`    | If these are wrong, registration still "succeeds" but no email goes out - the send is wrapped in a try/catch so one bad SMTP config doesn't take down signup |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`  | Must be your **test mode** keys (`rzp_test_...`), grabbed from the Razorpay dashboard with the Test Mode toggle on                                           |
| `ADMIN_SEED_EMAIL` / `ADMIN_SEED_PASSWORD` | Only used once, by `npm run seed:admin` - change the password after, or just treat it as the admin credentials                                               |
| `LOW_STOCK_CRON_SCHEDULE`                  | Standard cron syntax, defaults to every 30 minutes                                                                                                           |

## Testing a payment without a real card

This tripped me up the first time too: Razorpay's test mode doesn't send a
real OTP anywhere, by design. When you hit the mock bank page:

1. Use a test card number - `4111 1111 1111 1111` works, any future expiry,
   any 3-digit CVV
2. When it asks for an OTP, just type any 4-10 digit number, like `123456`
3. That's it - that counts as a successful authentication in test mode

Don't wait for a text message. It's not coming, and that's expected.

## A couple of things worth knowing about the design

**Prices are never trusted from the client.** Every price the builder shows
you gets recalculated against the database on the backend before anything
is charged. If you've been poking at the API directly and sending your own
price, that's why it's being ignored.

**The admin side is deliberately walled off**, not just by a route guard but
architecturally - it has its own login endpoint, its own auth context on the
frontend, its own token storage. A user session and an admin session can
exist in the same browser at the same time without stepping on each other.

**Order status only moves forward, one step at a time** - `Order Received →
In Kitchen → Sent to Delivery`. There's no API call that lets you jump from
"received" straight to "delivered," on purpose. Both the user's dashboard and
the admin's order panel poll every several seconds, so a status change shows
up pretty quickly without needing WebSockets for something this small.

**Stock only gets decremented after payment is actually confirmed** - not
when someone adds something to their cart, not even when they hit "pay."
If stock runs out for an ingredient in the gap between the price preview and
the payment going through, the system rolls back whatever it already
decremented rather than leaving the inventory numbers wrong.

## Known gaps / what I'd still do

Being honest about where this stands rather than pretending it's flawless:

- No order confirmation email yet after a successful payment - the order
  shows up on the dashboard, but nothing lands in your inbox
- No search or filtering on the dashboard - fine for 7 pizzas, would need it
  at 30
- Admin only sees a raw list of orders, no revenue/analytics view
- Delivery address is a free-text field, not a structured address with
  geocoding - fine for a project like this, not how you'd want it at scale
- Cart math on the frontend is just for display - it's always the backend's
  recalculated number that actually gets charged, which is correct, but
  means a stale cart price can briefly look slightly off until checkout

None of these are "secretly broken," they're just not built yet.

## Troubleshooting

**Dashboard shows no pizzas** → you haven't run `npm run seed:menu` yet, or
your `MONGO_URI` is pointing somewhere different than you think.

**Some ingredients show ₹0 extra cost when they shouldn't** → if you seeded
the menu a while back and then changed prices in `seedMenu.js`, the fix is
already in place (price fields always update on reseed now) - just rerun
`npm run seed:menu`. Stock won't be touched.

**Razorpay OTP screen just sits there** → see the payment testing section
above. No real OTP is sent in test mode - type any 4-10 digit number.

**Registered but never got a verification email** → check your SMTP
credentials in `.env`. The backend doesn't fail registration just because
email sending failed (so the account still gets created), but obviously you
won't get the link. You can also just check the database directly and flip
`isEmailVerified` to `true` for testing.

**Admin login says invalid credentials** → make sure you actually ran
`npm run seed:admin`, and that you're using the email/password that were in
`.env` _at the time you ran it_ - changing `.env` afterward doesn't change
the account that already exists.

---

For the blow-by-blow of how this was built in stages, plus the specific
things I verified versus couldn't verify along the way, see `DEVLOG.md`.
>>>>>>> 4ed63c3d62869076fda8648af89c6c00ca1a74b5
