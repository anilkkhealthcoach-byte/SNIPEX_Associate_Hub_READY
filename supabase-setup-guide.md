# Supabase Setup Guide - SNIPEX Associate Hub

This project is Supabase-ready. Only account connection and keys are left.

## 1. Create Supabase project
1. Open Supabase dashboard.
2. Create a new project.
3. Wait until the database is ready.

## 2. Copy keys
Open Project Settings -> API and copy:
- Project URL -> `SUPABASE_URL`
- anon public key -> `SUPABASE_ANON_KEY`
- service_role key -> `SUPABASE_SERVICE_ROLE_KEY`

Never expose the service_role key in frontend code.

## 3. Run schema
1. Open Supabase SQL Editor.
2. Open `supabase-schema.sql` from this project.
3. Paste all SQL.
4. Click Run.

This creates:
- profiles
- subscriptions
- payment_logs
- daily_video_usage
- video_progress
- crm_prospects
- coach_tasks
- recognition_awards
- downloads_log
- RLS policies

## 4. Enable email/password auth
Open Authentication -> Providers -> Email.
Enable email/password login.

For easy first testing, you may turn off mandatory email confirmation. For production, configure email templates and SMTP.

## 5. Set site URL and redirects
Authentication -> URL Configuration:

Local:
`http://localhost:5055`

Render/live:
`https://YOUR_DOMAIN.com`

Redirect URLs:
`http://localhost:5055/*`
`https://YOUR_DOMAIN.com/*`

## 6. Add Render environment variables
Render -> Your Service -> Environment:

```env
DEMO_MODE=false
AUTH_PROVIDER=supabase
SUPABASE_URL=your_project_url
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
PUBLIC_APP_URL=https://YOUR_DOMAIN.com
SUCCESS_URL=https://YOUR_DOMAIN.com/#/payment/success
FAILED_URL=https://YOUR_DOMAIN.com/#/payment/failed
```

Then click Manual Deploy -> Deploy latest commit.

## 7. Create first admin
Register one user from the website, then run this in Supabase SQL Editor:

```sql
update public.profiles
set role='admin', plan='leader'
where email='youradmin@email.com';
```

Now that user can access `/admin`.

## 8. Troubleshooting

### Login not working
Check:
- `DEMO_MODE=false`
- `AUTH_PROVIDER=supabase`
- `SUPABASE_URL` is correct
- `SUPABASE_ANON_KEY` is correct
- Email provider is enabled

### Profile missing
Run `supabase-schema.sql` again. Make sure the `profiles` table exists.

### RLS denied
For admin actions, the server uses `SUPABASE_SERVICE_ROLE_KEY`. Make sure it is present in Render and not exposed to frontend.

### Admin not opening
Check profile role:
```sql
select email, role, plan from public.profiles where email='youradmin@email.com';
```
Set role to `admin`.

## Demo Mode
If keys are not connected, set:
```env
DEMO_MODE=true
AUTH_PROVIDER=demo
```
The website will use local JSON demo login.
