# Deployment Guide - SNIPEX Associate Hub

## 1. Upload project to GitHub
Upload the full project folder contents, including:

```text
server.js
package.json
public/
data/
uploads/
lib/
supabase-schema.sql
supabase-setup-guide.md
razorpay-setup-guide.md
```

Do not upload only the ZIP file. Upload the actual files and folders.

## 2. Create Render Web Service
Render dashboard -> New + -> Web Service -> Connect GitHub repo.

Settings:

```text
Runtime: Node
Build Command: npm install
Start Command: npm start
Health Check Path: /api/health
```

## 3. First deploy in demo mode
Environment:

```env
DEMO_MODE=true
AUTH_PROVIDER=demo
RAZORPAY_ENABLED=false
PUBLIC_APP_URL=https://YOUR_RENDER_URL.onrender.com
SUCCESS_URL=https://YOUR_RENDER_URL.onrender.com/#/payment/success
FAILED_URL=https://YOUR_RENDER_URL.onrender.com/#/payment/failed
```

Deploy and test the site.

## 4. Connect Supabase
Follow `supabase-setup-guide.md`, then add:

```env
DEMO_MODE=false
AUTH_PROVIDER=supabase
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Manual Deploy -> Deploy latest commit.

## 5. Connect Razorpay
Follow `razorpay-setup-guide.md`, then add:

```env
RAZORPAY_ENABLED=true
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
PAYMENT_MODE=test
```

Webhook URL:

```text
https://YOUR_DOMAIN.com/api/razorpay/webhook
```

Manual Deploy -> Deploy latest commit.

## 6. Test checklist

- `/api/health` returns running
- Login works
- Register works
- Admin opens only for admin
- Pricing opens
- INR checkout creates Razorpay order
- Demo mode shows demo payment success
- Live mode opens Razorpay checkout
- Payment success activates plan only after verification
- Admin -> Supabase/Razorpay shows connection status
- Admin -> Payments shows payment log

## 7. Domain
After Render URL works, add custom domain in Render settings and update:

```env
PUBLIC_APP_URL=https://your-domain.com
SUCCESS_URL=https://your-domain.com/#/payment/success
FAILED_URL=https://your-domain.com/#/payment/failed
```

Then update Supabase redirect URLs and Razorpay webhook URL.

## Full Pro Publish Checklist
1. Upload the entire project to GitHub, including public, data, uploads, lib, and guides.
2. Render Web Service settings:
   - Build Command: npm install
   - Start Command: npm start
   - Health Check Path: /api/health
3. Add environment variables for Supabase/Razorpay when ready.
4. Keep DEMO_MODE=true for testing; switch to DEMO_MODE=false only after Supabase schema and Razorpay keys are configured.
5. Test these routes after deploy: /, /#/dashboard, /#/team, /#/recognition, /#/downloads, /#/admin.
