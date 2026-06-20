# SNIPEX Associate Hub

Premium associate learning, subscription, video room, CRM, script library, services, blog, culture, admin and Android-ready platform.

This version is upgraded with:

- Supabase-ready login/signup/auth architecture
- Demo-mode fallback login using local JSON database
- Razorpay-ready INR subscription checkout
- Server-side Razorpay order creation
- Server-side payment signature verification
- Razorpay webhook endpoint
- Admin integration status panel
- Admin payment logs panel
- Supabase SQL schema with RLS policies
- Razorpay and Supabase setup guides

## One-click local start

```bat
install.bat
start.bat
```

Then open:

```text
http://localhost:5055
```

## Demo login

```text
Admin:
admin@snipex.local
Admin@12345

Demo Associate:
associate@snipex.local
Associate@123
```

## Render deploy settings

```text
Build Command: npm install
Start Command: npm start
Health Check Path: /api/health
```

## Demo Mode vs Live Mode

### DEMO_MODE=true
- Local JSON login works
- Demo admin works
- Demo checkout works without charging money
- Supabase not required
- Razorpay not required

### DEMO_MODE=false
- Supabase auth is used when keys are present
- Razorpay checkout is used when keys are present
- Subscription activates only after server verification
- Admin role comes from Supabase profile role

## Environment variables

Copy `.env.example` and configure variables in Render Environment.

Important production variables:

```env
DEMO_MODE=false
AUTH_PROVIDER=supabase
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RAZORPAY_ENABLED=true
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
PAYMENT_MODE=test
PUBLIC_APP_URL=https://YOUR_DOMAIN.com
SUCCESS_URL=https://YOUR_DOMAIN.com/#/payment/success
FAILED_URL=https://YOUR_DOMAIN.com/#/payment/failed
```

## Supabase setup

Read:

```text
supabase-setup-guide.md
```

Run:

```text
supabase-schema.sql
```

inside Supabase SQL Editor.

## Razorpay setup

Read:

```text
razorpay-setup-guide.md
```

Webhook URL:

```text
https://YOUR_DOMAIN.com/api/razorpay/webhook
```

## Admin panel

Open:

```text
/admin
```

Admin tabs include:
- Dashboard stats
- Content manager
- Upload area
- Branding settings
- Supabase/Razorpay status
- Payment logs
- Users and video logs

## Important safe branding disclaimer

This platform is an independent associate education and business-support platform. It is not the official Herbalife corporate website unless explicitly stated by authorized brand ownership. All wellness, product, income, and business-related content must follow applicable laws, brand guidelines, and platform policies.

## FULL PRO UI MODULES ADDED
This ZIP includes the full professional publish-ready UI upgrade:

- Premium graphical landing page with dashboard mockup, floating cards, soft visual sections and strong CTA flow.
- My Personal Office dashboard with today mission, DMO score, growth score, coach tasks and recognition progress.
- Team & Coach Management Center: My Coach profile, team tree, coach tasks, team health score, inactive alerts and team reports.
- Qualifier & Recognition Center: qualifier rules, performance entry, recognition wall, badge/certificate UI and admin approval.
- Download Material Library: download cards, optional watermark log, category/search-ready UI and admin upload manager.
- Customer Care Tracker: customers, feedback, reorder reminder and safe care notes.
- New Associate Finder: warm market builder, daily 10 contact challenge and ethical invitation guidance.
- Event system: event list, registration, attendance tracking ready.
- Full admin upload manager UI plus payments/integration status panels.

Everything still runs with:

```bash
npm install
npm start
```

Render settings remain:

```text
Build Command: npm install
Start Command: npm start
Health Check Path: /api/health
```

