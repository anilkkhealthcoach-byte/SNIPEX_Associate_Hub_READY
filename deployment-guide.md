# Deployment Guide

## Local production run

```bash
npm install
npm start
```

## VPS deployment

1. Copy the project folder to a VPS.
2. Install Node.js 18+.
3. Set environment variables from `.env.example`.
4. Run `npm start` behind Nginx/Caddy reverse proxy.
5. Point your domain to the VPS.
6. Enable HTTPS.

## Production hardening checklist

- Replace JSON database with PostgreSQL.
- Use Prisma migrations from `prisma/schema.prisma`.
- Use a secure session store such as Redis/database sessions.
- Add Razorpay and Stripe live webhook verification.
- Store uploads in S3-compatible object storage.
- Add file size/type security scans.
- Add email SMTP provider.
- Add rate limiting at proxy level.
- Change default admin password.
- Configure privacy policy, terms, refund policy and app content policies.

## Environment variables

Copy `.env.example` to `.env` and fill real production values.
