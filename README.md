# SNIPEX Associate Hub

A complete local-ready associate learning, culture, subscription, services, blog, video room, CRM, script library, problem-solver and admin platform.

## One-click Windows start

1. Install Node.js 18 or newer.
2. Double-click `install.bat` once.
3. Double-click `start.bat`.
4. Open `http://localhost:5055`.

## Demo accounts

Admin:
- Email: `admin@snipex.local`
- Password: `Admin@12345`

Demo associate:
- Email: `associate@snipex.local`
- Password: `Associate@123`

## Included features

- Premium landing page
- INR/USD pricing toggle
- Monthly/annual pricing toggle
- Coupon placeholder support: `LAUNCH20`, `SNIPEX100`
- Login/register/session authentication
- User dashboard
- Daily DMO checklist with score
- 7-day, 30-day and 90-day roadmap content
- Script library with copy buttons
- Objection/problem solver with guided questions
- CRM with Kanban, table view, follow-up date and CSV export
- WhatsApp/social media growth tools
- Culture modules, pledge and weekly challenge
- Daily 2-hour video room
- Timer counts only while video is playing
- Video progress and daily usage saved in local database
- Admin panel stats
- Admin flexible content manager
- Admin upload area
- Admin branding settings
- Admin video usage logs and manual reset
- Blog system
- Services and service-request system
- Android wrapper guide and Play Store preparation guide

## Local database

The app uses `data/db.json` for one-click local operation. This avoids Windows dependency failures and makes the ZIP immediately runnable.

For production, migrate the included data model to PostgreSQL/Prisma using `prisma/schema.prisma` and configure real auth, storage, payment webhooks and Google Play Billing.

## Payments

Website checkout currently activates subscription through a clearly named integration-ready placeholder. Before production:

- Add Razorpay for INR payments.
- Add Stripe for USD payments.
- Validate webhook signatures.
- Activate subscription only after verified payment.
- In Android, use Google Play Billing for digital-content subscriptions.

## Compliance disclaimer

This platform is an independent associate education and business-support platform. It is not the official Herbalife corporate website unless explicitly stated by authorized brand ownership. All wellness, product, income, and business-related content must follow applicable laws, brand guidelines, and platform policies.
