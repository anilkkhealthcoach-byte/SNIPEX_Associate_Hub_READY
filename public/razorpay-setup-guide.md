# Razorpay Setup Guide - SNIPEX Associate Hub

This project is Razorpay-ready for INR subscription payments. Only account keys and webhook setup are left.

## 1. Create Razorpay account
Create or open your Razorpay dashboard.

## 2. Get test keys
Go to Account & Settings -> API Keys.
Generate or copy:
- Key ID -> `RAZORPAY_KEY_ID`
- Key Secret -> `RAZORPAY_KEY_SECRET`

Use test keys first.

## 3. Add Render environment variables
Render -> Your Service -> Environment:

```env
RAZORPAY_ENABLED=true
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=your_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
PAYMENT_MODE=test
PUBLIC_APP_URL=https://YOUR_DOMAIN.com
SUCCESS_URL=https://YOUR_DOMAIN.com/#/payment/success
FAILED_URL=https://YOUR_DOMAIN.com/#/payment/failed
```

If you are testing without Supabase, keep:
```env
DEMO_MODE=true
```

For real auth + real test payments:
```env
DEMO_MODE=false
AUTH_PROVIDER=supabase
```

## 4. Add webhook
In Razorpay dashboard, create a webhook:

Webhook URL:
`https://YOUR_DOMAIN.com/api/razorpay/webhook`

Recommended events:
- `payment.captured`
- `payment.failed`

Set webhook secret and paste the same value into:
`RAZORPAY_WEBHOOK_SECRET`

## 5. Test checkout
1. Login to the website.
2. Open Pricing.
3. Select INR.
4. Click Subscribe.
5. Razorpay checkout opens when keys are connected.
6. After payment, backend verifies signature before activating subscription.

## 6. Switch to live
After testing:
```env
PAYMENT_MODE=live
RAZORPAY_KEY_ID=rzp_live_xxxxx
RAZORPAY_KEY_SECRET=live_secret
RAZORPAY_WEBHOOK_SECRET=live_webhook_secret
```
Redeploy service.

## Security rules already coded
- Backend calculates price. Frontend price is not trusted.
- Razorpay order is created server-side.
- Payment is not activated before server signature verification.
- Webhook signature is verified.
- Duplicate payment processing is prevented by checking saved order status.
- Razorpay secret keys are never sent to frontend.

## Demo Mode
If `DEMO_MODE=true` or keys are missing, checkout creates a demo order and shows a demo success button. No real money is charged.

For production, set:
```env
DEMO_MODE=false
RAZORPAY_ENABLED=true
```
