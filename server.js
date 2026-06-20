
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const url = require('url');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const UPLOADS = path.join(ROOT, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const PORT = Number(process.env.PORT || 5055);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@snipex.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@12345';
const DISCLAIMER = 'This platform is an independent associate education and business-support platform. It is not the official Herbalife corporate website unless explicitly stated by authorized brand ownership. All wellness, product, income, and business-related content must follow applicable laws, brand guidelines, and platform policies.';

// Live integration switches. DEMO_MODE=true keeps the JSON database login and demo checkout working.
// DEMO_MODE=false activates Supabase/Razorpay flows when keys are provided.
const DEMO_MODE = String(process.env.DEMO_MODE || 'true').toLowerCase() !== 'false';
const AUTH_PROVIDER = String(process.env.AUTH_PROVIDER || (DEMO_MODE ? 'demo' : 'supabase')).toLowerCase();
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
const RAZORPAY_ENABLED = String(process.env.RAZORPAY_ENABLED || 'false').toLowerCase() === 'true';
const PAYMENT_MODE = process.env.PAYMENT_MODE || 'test';
const PUBLIC_APP_URL = process.env.PUBLIC_APP_URL || `http://localhost:${PORT}`;
const SUCCESS_URL = process.env.SUCCESS_URL || `${PUBLIC_APP_URL}/#/payment/success`;
const FAILED_URL = process.env.FAILED_URL || `${PUBLIC_APP_URL}/#/payment/failed`;

for (const dir of [DATA_DIR, UPLOADS, PUBLIC]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function id(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}
function todayKey(tz = 'Asia/Kolkata') {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  return fmt.format(new Date());
}
function nowISO() { return new Date().toISOString(); }
function hashPassword(password, salt = crypto.randomBytes(12).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  return hashPassword(password, salt) === stored;
}
function clone(x) { return JSON.parse(JSON.stringify(x)); }
function slugify(text) {
  return String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
function defaultDb() {
  const adminId = id('usr');
  const userId = id('usr');
  const planFree = id('plan');
  const planStarter = id('plan');
  const planGrowth = id('plan');
  const planLeader = id('plan');
  const course1 = id('course');
  const course2 = id('course');
  const course3 = id('course');
  const course4 = id('course');
  const course5 = id('course');
  return {
    meta: { version: 1, seededAt: nowISO(), disclaimer: DISCLAIMER },
    settings: {
      platformName: 'SNIPEX Associate Hub',
      brandOptions: ['SNIPEX Associate Hub', 'SNIPEX Herbal Growth Academy', 'SNIPEX Associate Culture Club', 'SNIPEX Herbalife Associate Learning Hub', 'Associate Success Hub by SNIPEX'],
      defaultCurrency: 'INR',
      timezone: 'Asia/Kolkata',
      appUrl: `http://localhost:${PORT}`,
      supportEmail: 'support@snipex.local'
    },
    users: [
      { id: adminId, name: 'SNIPEX Admin', email: ADMIN_EMAIL, passwordHash: hashPassword(ADMIN_PASSWORD), role: 'ADMIN', plan: 'LEADER', currency: 'INR', timezone: 'Asia/Kolkata', createdAt: nowISO(), favorites: [] },
      { id: userId, name: 'Demo Associate', email: 'associate@snipex.local', passwordHash: hashPassword('Associate@123'), role: 'USER', plan: 'GROWTH', currency: 'INR', timezone: 'Asia/Kolkata', createdAt: nowISO(), favorites: [] }
    ],
    sessions: [],
    plans: [
      { id: planFree, code: 'FREE', name: 'Free Plan', monthlyINR: 0, annualINR: 0, monthlyUSD: 0, annualUSD: 0, badge: 'Start Free', features: ['Selected blogs', 'Basic associate culture articles', 'Limited free resources', 'No premium videos', 'No premium tools'], access: 'FREE', active: true },
      { id: planStarter, code: 'STARTER', name: 'Starter Plan', monthlyINR: 499, annualINR: 4999, monthlyUSD: 9, annualUSD: 90, badge: 'Save 2 Months', features: ['Daily video room', 'Starter roadmap', 'Basic scripts', 'Selected problem solver templates'], access: 'PREMIUM', active: true },
      { id: planGrowth, code: 'GROWTH', name: 'Growth Plan', monthlyINR: 999, annualINR: 9999, monthlyUSD: 19, annualUSD: 180, badge: 'Best Value', features: ['All Starter features', 'CRM', 'DMO dashboard', 'Objection center', 'Social media planner'], access: 'PREMIUM', active: true },
      { id: planLeader, code: 'LEADER', name: 'Leader Plan', monthlyINR: 1999, annualINR: 19999, monthlyUSD: 39, annualUSD: 360, badge: 'Maximum Access', features: ['Everything in Growth', 'Leader-only videos', '90-day leader roadmap', 'Advanced culture tools', 'Team onboarding assets'], access: 'LEADER', active: true }
    ],
    coupons: [
      { id: id('coupon'), code: 'LAUNCH20', type: 'PERCENT', value: 20, active: true, note: 'Launch offer coupon' },
      { id: id('coupon'), code: 'SNIPEX100', type: 'FLAT_INR', value: 100, active: true, note: 'INR discount' }
    ],
    subscriptions: [
      { id: id('sub'), userId, planCode: 'GROWTH', billing: 'ANNUAL', currency: 'INR', status: 'ACTIVE', startedAt: nowISO(), expiresAt: new Date(Date.now() + 365*24*3600*1000).toISOString(), amount: 9999 }
    ],
    payments: [],
    videos: [
      { id: id('vid'), title: 'Welcome to Daily Associate Video Room', description: 'Sample local video. Admin can replace this with your training upload.', src: '/uploads/sample-training.mp4', access: 'FREE_DAILY_ROOM', category: 'New Associate', duration: '00:00:06', createdAt: nowISO() },
      { id: id('vid'), title: 'Follow-up Discipline Training', description: 'Premium training placeholder.', src: '/uploads/sample-training.mp4', access: 'PREMIUM_COURSE', category: 'Follow-up', duration: '00:00:06', createdAt: nowISO() },
      { id: id('vid'), title: 'Leader Culture Session', description: 'Leader-only training placeholder.', src: '/uploads/sample-training.mp4', access: 'LEADER_ONLY', category: 'Leadership', duration: '00:00:06', createdAt: nowISO() }
    ],
    dailyUsage: [],
    videoProgress: [],
    courses: [
      { id: course1, slug: 'new-associate-start-here', title: 'New Associate Start Here', category: 'New Associate Start Here', access: 'FREE', description: 'A clear first-week learning path for a new wellness associate.', lessons: [
        { id: id('lesson'), title: 'Platform Orientation', type: 'text', minutes: 8, content: 'Understand dashboard, video room, scripts, CRM and daily routine.' },
        { id: id('lesson'), title: 'First 10 Contacts', type: 'video', minutes: 12, videoId: null, content: 'How to prepare your first warm contact list ethically.' },
        { id: id('lesson'), title: 'Safe Claims Checklist', type: 'text', minutes: 10, content: 'Avoid cure claims, guaranteed income and misleading before/after promises.' }
      ] },
      { id: course2, slug: 'daily-method-of-operation', title: 'Daily Method of Operation', category: 'Daily Method of Operation', access: 'PREMIUM', description: 'Build a daily rhythm for consistent, compliant growth.', lessons: [
        { id: id('lesson'), title: 'Morning Plan', type: 'text', minutes: 7, content: 'Plan learning, prospecting, follow-up and customer care.' },
        { id: id('lesson'), title: 'Night Review', type: 'text', minutes: 7, content: 'Review score and prepare tomorrow.' }
      ] },
      { id: course3, slug: 'prospecting-and-invitation', title: 'Prospecting and Invitation', category: 'Prospecting and Invitation', access: 'PREMIUM', description: 'Scripts and systems for respectful invitations.', lessons: [
        { id: id('lesson'), title: 'Invitation Basics', type: 'text', minutes: 10, content: 'Keep message short, human, non-pushy and clear.' }
      ] },
      { id: course4, slug: 'objection-handling-mastery', title: 'Objection Handling Mastery', category: 'Objection Handling', access: 'PREMIUM', description: 'Answer doubts without pressure or false claims.', lessons: [
        { id: id('lesson'), title: 'Listen Before Reply', type: 'text', minutes: 9, content: 'Clarify the real concern before sending a script.' }
      ] },
      { id: course5, slug: 'leadership-culture', title: 'Leadership Culture', category: 'Leadership Training', access: 'LEADER', description: 'Team respect, events, onboarding and ethical leadership.', lessons: [
        { id: id('lesson'), title: 'Leader Mindset', type: 'text', minutes: 11, content: 'Serve first. Guide with clarity. Never pressure or mislead.' }
      ] }
    ],
    blogPosts: [
      { id: id('blog'), slug: 'first-7-days-as-new-associate', title: 'First 7 Days as a New Associate', category: 'Associate Growth', tags: ['starter','roadmap'], access: 'FREE', featured: true, excerpt: 'A simple first-week plan to avoid confusion.', body: 'Start with product knowledge basics, safe communication, list building, and daily learning. Avoid income promises and health cure claims.', image: '/assets/blog-growth.svg', published: true, createdAt: nowISO() },
      { id: id('blog'), slug: 'how-to-follow-up-without-pressure', title: 'How to Follow Up Without Pressure', category: 'Customer Care', tags: ['follow-up'], access: 'FREE', featured: true, excerpt: 'Respectful follow-up builds trust.', body: 'Use short, helpful reminders. Ask if they need clarity. Do not spam, guilt, or overpromise.', image: '/assets/blog-care.svg', published: true, createdAt: nowISO() },
      { id: id('blog'), slug: 'social-media-content-compliance', title: 'Social Media Content Compliance Basics', category: 'Compliance', tags: ['social','compliance'], access: 'PREMIUM', featured: false, excerpt: 'Avoid risky claims and build long-term trust.', body: 'Use lifestyle, routine, learning and community content. Avoid guaranteed transformations, cure claims or income guarantees.', image: '/assets/blog-compliance.svg', published: true, createdAt: nowISO() }
    ],
    services: [
      { id: id('svc'), slug: 'profile-setup-help', title: 'Profile Setup Help', priceINR: 499, priceUSD: 9, description: 'Get guidance for a clean associate profile and bio.', access: 'FREE' },
      { id: id('svc'), slug: 'poster-banner-design', title: 'Poster/Banner Design Request', priceINR: 999, priceUSD: 19, description: 'Request compliant poster/banner ideas for events or learning.', access: 'PREMIUM' },
      { id: id('svc'), slug: 'script-support', title: 'Script Support', priceINR: 799, priceUSD: 15, description: 'Personalized invitation and follow-up script help.', access: 'PREMIUM' },
      { id: id('svc'), slug: 'compliance-review', title: 'Compliance Content Review', priceINR: 1499, priceUSD: 29, description: 'Review wording for safe wellness/business content.', access: 'LEADER' },
      { id: id('svc'), slug: 'team-onboarding-plan', title: 'Team Onboarding Plan', priceINR: 1999, priceUSD: 39, description: 'Create a team onboarding checklist and session plan.', access: 'LEADER' }
    ],
    serviceRequests: [],
    problems: [
      { id: id('prob'), slug: 'do-not-know-how-to-start', title: 'I do not know how to start', category: 'Starter', access: 'FREE', questions: ['How many days have you been active?', 'Do you have a contact list?', 'What is your biggest fear?'], explanation: 'Most new associates are confused because they try to do everything at once.', steps: ['Complete the 7-day starter roadmap.', 'Write 20 warm contacts.', 'Watch one starter video.', 'Send 3 simple invitations.', 'Review your DMO score at night.'], whatsapp: 'Hi {name}, I am learning a new wellness business system and would value your feedback. Can I share a short overview?', call: 'Keep the call under 2 minutes. Ask permission first, then invite for a short overview.', mistakes: ['Do not over-explain.', 'Do not make income or cure claims.', 'Do not pressure family/friends.'], nextAction: 'Open roadmap and complete Day 1.' },
      { id: id('prob'), slug: 'people-say-product-costly', title: 'People say product is costly', category: 'Objection', access: 'FREE', questions: ['Did they compare price or value?', 'Are they a customer or prospect?', 'Did they ask for details?'], explanation: 'Price objection usually means value is not clear yet.', steps: ['Acknowledge the concern.', 'Explain value without exaggerated claims.', 'Offer smaller starter guidance if available.', 'Ask what result or routine they are looking for.'], whatsapp: 'I understand. Many people first compare price only. The right way is to understand routine, usage and value. I can explain simply, no pressure.', call: 'Acknowledge first, then ask what they are comparing with.', mistakes: ['Do not argue.', 'Do not promise guaranteed results.', 'Do not discount without plan.'], nextAction: 'Send value explanation and schedule follow-up.' },
      { id: id('prob'), slug: 'people-do-not-reply', title: 'People do not reply', category: 'Follow-up', access: 'PREMIUM', questions: ['How many follow-ups sent?', 'Was the first message personal?', 'Did you ask a clear question?'], explanation: 'No reply often means message was too long, unclear or sent at wrong time.', steps: ['Wait respectfully.', 'Send a short follow-up.', 'Ask a yes/no question.', 'Stop after reasonable attempts.'], whatsapp: 'Hi {name}, just checking if you got time to see my last message. Should I send the short details here?', call: 'Keep tone friendly and optional.', mistakes: ['Do not spam.', 'Do not guilt-trip.', 'Do not send 10 messages.'], nextAction: 'Use Follow-up 1 script from library.' }
    ],
    scripts: [
      { id: id('script'), title: 'New Invitation', category: 'Invitation', access: 'FREE', body: 'Hi {name}, I am learning a wellness business system and wanted to invite you to see a short overview. No pressure — can I share details?' },
      { id: id('script'), title: 'Warm Market Message', category: 'Invitation', access: 'FREE', body: 'Hey {name}, I trust your opinion. I have started something in wellness and would love your honest feedback on a short presentation.' },
      { id: id('script'), title: 'Follow-up 1', category: 'Follow-up', access: 'FREE', body: 'Hi {name}, did you get a chance to check the information I sent? I can answer any question simply.' },
      { id: id('script'), title: 'Follow-up After No Reply', category: 'Follow-up', access: 'PREMIUM', body: 'Hi {name}, no hurry. Should I send a shorter summary or close this for now?' },
      { id: id('script'), title: 'Price Objection', category: 'Objection', access: 'FREE', body: 'I understand. Instead of only price, it is better to see value, usage and your goal. I can explain in simple points.' },
      { id: id('script'), title: 'Event Invite', category: 'Event', access: 'PREMIUM', body: 'Hi {name}, we have a short learning session this week about wellness routine and business basics. Would you like to attend as a guest?' },
      { id: id('script'), title: 'Customer Care After Purchase', category: 'Customer Care', access: 'PREMIUM', body: 'Hi {name}, just checking if you started your routine. Tell me if you need usage guidance or have any doubt.' },
      { id: id('script'), title: 'Team Motivation Message', category: 'Team', access: 'LEADER', body: 'Team, today focus on simple actions: learn, invite, follow-up, serve customers, and review. Consistency beats pressure.' }
    ],
    socialIdeas: Array.from({length: 30}, (_, i) => ({ id: id('social'), day: i+1, title: `Day ${i+1} Content Idea`, type: ['Post','Reel','Story'][i%3], caption: `Share one safe learning point from your associate journey. Keep it honest and avoid income/medical claims.`, hashtags: '#wellnessjourney #learning #discipline', access: i < 7 ? 'FREE' : 'PREMIUM' })),
    culture: [
      { id: id('culture'), title: 'Customer-first Mindset', type: 'Module', access: 'FREE', body: 'Serve the person first. Understand their needs. Do not push products or business.' },
      { id: id('culture'), title: 'Follow-up Ethics', type: 'Guide', access: 'FREE', body: 'Follow up with respect. Give space. Stop when the person says no.' },
      { id: id('culture'), title: 'Leadership Attitude', type: 'Module', access: 'LEADER', body: 'Leaders create clarity, safety, discipline and culture.' }
    ],
    cultureQuotes: ['Discipline creates trust.', 'Serve first, sell second.', 'Clear communication beats pressure.', 'A strong team culture starts with respect.'],
    roadmap: [
      { id: id('road'), title: '7-Day Starter Roadmap', days: 7, access: 'FREE', steps: ['Complete profile', 'Watch starter video', 'Write 20 contacts', 'Send 3 invitations', 'Learn safe claims', 'Complete DMO checklist', 'Review week and plan next steps'] },
      { id: id('road'), title: '30-Day Growth Roadmap', days: 30, access: 'PREMIUM', steps: ['Build daily DMO', 'Track leads', 'Follow-up every day', 'Post compliant content', 'Attend weekly learning', 'Review CRM', 'Improve scripts weekly'] },
      { id: id('road'), title: '90-Day Leader Roadmap', days: 90, access: 'LEADER', steps: ['Build onboarding flow', 'Host team session', 'Coach follow-up ethics', 'Review culture score', 'Create weekly challenge', 'Build leaders', 'Audit compliance'] }
    ],
    prospects: [],
    dmoTemplates: [
      { id: id('dmo'), title: 'Morning mindset checklist', category: 'Morning', access: 'FREE' },
      { id: id('dmo'), title: 'Prospecting checklist', category: 'Prospecting', access: 'FREE' },
      { id: id('dmo'), title: 'Follow-up checklist', category: 'Follow-up', access: 'FREE' },
      { id: id('dmo'), title: 'Customer care checklist', category: 'Care', access: 'PREMIUM' },
      { id: id('dmo'), title: 'Social media task checklist', category: 'Social', access: 'PREMIUM' },
      { id: id('dmo'), title: 'Learning task checklist', category: 'Learning', access: 'FREE' },
      { id: id('dmo'), title: 'Night review checklist', category: 'Review', access: 'FREE' }
    ],
    userDmoLogs: [],
    testimonials: [
      { id: id('test'), name: 'Aarav', role: 'New Associate', text: 'The roadmap gave me clarity in my first week.' },
      { id: id('test'), name: 'Meera', role: 'Growth User', text: 'Scripts and follow-up reminders helped me stay consistent.' },
      { id: id('test'), name: 'Kabir', role: 'Leader', text: 'Culture modules are useful for team onboarding.' }
    ],
    faqs: [
      { id: id('faq'), q: 'Is this the official Herbalife website?', a: 'No. This is an independent associate education and business-support platform unless official authorization is provided.' },
      { id: id('faq'), q: 'How does the 2-hour video room work?', a: 'The timer counts only while the video is playing and resets daily according to your timezone.' },
      { id: id('faq'), q: 'Can admin upload videos?', a: 'Yes. Admin can add local/video URLs and generic uploads from the admin upload area.' },
      { id: id('faq'), q: 'Are payments live?', a: 'The project includes integration-ready placeholders. Add Razorpay/Stripe/Play Billing keys before production.' }
    ],
    uploads: []
  };
}
function loadDb() {
  if (!fs.existsSync(DB_PATH)) saveDb(defaultDb());
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}
function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}
function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}
function accessRank(accessOrPlan) {
  const v = String(accessOrPlan || 'FREE').toUpperCase();
  if (['ADMIN','LEADER','LEADER_ONLY'].includes(v)) return 3;
  if (['GROWTH','STARTER','PREMIUM','PREMIUM_COURSE'].includes(v)) return 2;
  if (['USER','FREE','FREE_DAILY_ROOM'].includes(v)) return 1;
  return 0;
}
function canAccess(user, access) {
  if (!access || access === 'FREE' || access === 'FREE_DAILY_ROOM') return true;
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  return accessRank(user.plan) >= accessRank(access);
}
function getToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7);
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/snipex_token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}
function getUser(req, db) {
  const token = getToken(req);
  if (!token) return null;
  const session = db.sessions.find(s => s.token === token && new Date(s.expiresAt) > new Date());
  if (!session) return null;
  return db.users.find(u => u.id === session.userId) || null;
}
async function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 25 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try { resolve(JSON.parse(body)); }
      catch { resolve({ raw: body }); }
    });
    req.on('error', reject);
  });
}
function send(res, status, payload, headers = {}) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
  res.writeHead(status, { 'Content-Type': typeof payload === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}
function ok(res, data = {}) { send(res, 200, { ok: true, ...data }); }
function fail(res, status, message, extra = {}) { send(res, status, { ok: false, error: message, ...extra }); }
function requireUser(req, res, db) {
  const user = getUser(req, db);
  if (!user) { fail(res, 401, 'Login required'); return null; }
  return user;
}
function requireAdmin(req, res, db) {
  const user = requireUser(req, res, db);
  if (!user) return null;
  if (user.role !== 'ADMIN') { fail(res, 403, 'Admin access required'); return null; }
  return user;
}
function activeSubFor(db, userId) {
  return db.subscriptions.filter(s => s.userId === userId && s.status === 'ACTIVE' && new Date(s.expiresAt) > new Date()).sort((a,b)=> new Date(b.expiresAt)-new Date(a.expiresAt))[0] || null;
}
function routeParts(pathname) { return pathname.split('/').filter(Boolean); }
function addDays(days) { return new Date(Date.now() + days*24*3600*1000).toISOString(); }
function addMonths(n) { const d = new Date(); d.setMonth(d.getMonth() + n); return d.toISOString(); }
function addYears(n) { const d = new Date(); d.setFullYear(d.getFullYear() + n); return d.toISOString(); }
function sanitizeFileName(name) { return path.basename(String(name || 'upload.bin')).replace(/[^a-zA-Z0-9._-]/g, '_'); }
function supabaseReady() { return !!(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_SERVICE_ROLE_KEY); }
function liveSupabaseAuth() { return !DEMO_MODE && AUTH_PROVIDER === 'supabase' && supabaseReady(); }
function razorpayReady() { return !!(RAZORPAY_ENABLED && RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET); }
function integrationStatus() {
  return {
    demoMode: DEMO_MODE,
    authProvider: AUTH_PROVIDER,
    supabase: { connected: supabaseReady(), urlPresent: !!SUPABASE_URL, anonKeyPresent: !!SUPABASE_ANON_KEY, serviceRoleKeyPresent: !!SUPABASE_SERVICE_ROLE_KEY },
    razorpay: { enabled: RAZORPAY_ENABLED, connected: razorpayReady(), keyIdPresent: !!RAZORPAY_KEY_ID, secretPresent: !!RAZORPAY_KEY_SECRET, webhookSecretPresent: !!RAZORPAY_WEBHOOK_SECRET, mode: PAYMENT_MODE },
    appUrl: PUBLIC_APP_URL, successUrl: SUCCESS_URL, failedUrl: FAILED_URL
  };
}
function getSupabaseClients() {
  const { createClient } = require('@supabase/supabase-js');
  return {
    anon: createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } }),
    admin: createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  };
}
async function supabaseSignUp(body) {
  const { anon, admin } = getSupabaseClients();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const name = String(body.name || body.fullName || 'New Associate').trim();
  const { data, error } = await anon.auth.signUp({ email, password, options: { data: { full_name: name } } });
  if (error) throw new Error(error.message);
  const authUser = data.user;
  if (!authUser) throw new Error('Supabase did not return a user. Check email confirmation settings.');
  const profile = { id: authUser.id, full_name: name, email, phone: body.phone || '', city: body.city || '', role: (body.role || 'associate').toLowerCase(), plan: 'free', status: 'active', currency: body.currency || 'INR', timezone: body.timezone || 'Asia/Kolkata', updated_at: nowISO() };
  const { error: profileError } = await admin.from('profiles').upsert(profile);
  if (profileError) throw new Error('Signup created auth user but profile insert failed: ' + profileError.message);
  return { authUser, profile };
}
async function supabaseSignIn(email, password) {
  const { anon, admin } = getSupabaseClients();
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  const authUser = data.user;
  const { data: profile, error: profErr } = await admin.from('profiles').select('*').eq('id', authUser.id).single();
  if (profErr) throw new Error('Login ok, but profile missing: ' + profErr.message);
  return { authUser, session: data.session, profile };
}
function profileToLocalUser(profile) {
  const role = String(profile.role || 'associate').toLowerCase() === 'admin' ? 'ADMIN' : String(profile.role || 'USER').toUpperCase().replace(/\s+/g, '_');
  return { id: profile.id, name: profile.full_name || profile.email, email: profile.email, role, plan: String(profile.plan || 'free').toUpperCase(), currency: profile.currency || 'INR', timezone: profile.timezone || 'Asia/Kolkata', createdAt: profile.created_at || nowISO(), favorites: [] };
}
async function readRawBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 25 * 1024 * 1024) { reject(new Error('Payload too large')); req.destroy(); } });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}
function calculateCheckoutAmount(db, planCode, billing, currency, couponCode) {
  const plan = db.plans.find(p => p.code === String(planCode || '').toUpperCase());
  if (!plan) throw new Error('Plan not found');
  const bill = String(billing || 'MONTHLY').toUpperCase();
  const cur = String(currency || 'INR').toUpperCase();
  const amountKey = bill === 'ANNUAL' ? (cur === 'USD' ? 'annualUSD' : 'annualINR') : (cur === 'USD' ? 'monthlyUSD' : 'monthlyINR');
  let amount = Number(plan[amountKey] || 0);
  let discount = 0;
  let coupon = null;
  if (couponCode) {
    coupon = db.coupons.find(c => c.active && c.code.toUpperCase() === String(couponCode).toUpperCase()) || null;
    if (coupon) {
      if (coupon.type === 'PERCENT') discount = Math.round(amount * coupon.value / 100);
      if (coupon.type === 'FLAT_INR' && cur === 'INR') discount = Number(coupon.value || 0);
      amount = Math.max(0, amount - discount);
    }
  }
  return { plan, billing: bill, currency: cur, amount, discount, coupon };
}
function activateSubscription(db, user, plan, billing, currency, amount, provider, providerId) {
  db.subscriptions = db.subscriptions.filter(s => !(s.userId === user.id && s.status === 'ACTIVE'));
  const expiry = billing === 'ANNUAL' ? addYears(1) : addMonths(1);
  const sub = { id: id('sub'), userId: user.id, planCode: plan.code, plan: plan.code.toLowerCase(), billing, billingCycle: billing.toLowerCase(), currency, status: 'ACTIVE', startedAt: nowISO(), starts_at: nowISO(), expiresAt: expiry, expires_at: expiry, amount, provider, provider_subscription_id: providerId || '' };
  db.subscriptions.push(sub);
  user.plan = plan.code; user.currency = currency;
  return sub;
}
function verifyRazorpaySignature(orderId, paymentId, signature) {
  const expected = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(String(expected)), Buffer.from(String(signature || ''))); } catch { return false; }
}
function verifyWebhookSignature(rawBody, signature) {
  if (!RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = crypto.createHmac('sha256', RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(String(expected)), Buffer.from(String(signature || ''))); } catch { return false; }
}
function hasAccess(plan, requiredPlan) { return accessRank(plan) >= accessRank(requiredPlan); }

async function handleApi(req, res, pathname) {
  const db = loadDb();
  const method = req.method;
  const user = getUser(req, db);
  const parts = routeParts(pathname);

  try {
    if (method === 'GET' && pathname === '/api/health') return ok(res, { name: db.settings.platformName, time: nowISO(), status: 'running', integrations: integrationStatus() });
    if (method === 'GET' && pathname === '/api/bootstrap') {
      return ok(res, {
        settings: db.settings,
        disclaimer: DISCLAIMER,
        plans: db.plans,
        testimonials: db.testimonials,
        faqs: db.faqs,
        stats: { courses: db.courses.length, scripts: db.scripts.length, problems: db.problems.length, services: db.services.length },
        user: publicUser(user),
        integrations: integrationStatus()
      });
    }
    if (method === 'GET' && pathname === '/api/auth/status') {
      return ok(res, { integrations: integrationStatus() });
    }
    if (method === 'POST' && pathname === '/api/auth/register') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || body.fullName || 'New Associate').trim();
      if (!email.includes('@') || password.length < 6) return fail(res, 400, 'Valid email and 6+ character password required');

      if (liveSupabaseAuth()) {
        try {
          const { profile } = await supabaseSignUp(body);
          const newUser = profileToLocalUser(profile);
          const existingIndex = db.users.findIndex(u => u.id === newUser.id || u.email === newUser.email);
          if (existingIndex >= 0) db.users[existingIndex] = { ...db.users[existingIndex], ...newUser };
          else db.users.push({ ...newUser, passwordHash: 'SUPABASE_AUTH_USER' });
          const token = crypto.randomBytes(32).toString('hex');
          db.sessions.push({ token, userId: newUser.id, provider: 'supabase', createdAt: nowISO(), expiresAt: addDays(30) });
          saveDb(db);
          return ok(res, { user: publicUser(newUser), token, provider: 'supabase', message: 'Supabase signup ready. If email confirmation is enabled, verify email before login.' });
        } catch (e) { return fail(res, 400, e.message); }
      }

      if (db.users.some(u => u.email === email)) return fail(res, 409, 'Email already registered');
      const roleRaw = String(body.role || 'USER').toUpperCase().replace(/\s+/g, '_');
      const newUser = { id: id('usr'), name, email, passwordHash: hashPassword(password), role: roleRaw === 'ADMIN' ? 'USER' : roleRaw, plan: 'FREE', currency: body.currency || 'INR', timezone: body.timezone || 'Asia/Kolkata', createdAt: nowISO(), favorites: [] };
      db.users.push(newUser);
      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.push({ token, userId: newUser.id, provider: 'demo', createdAt: nowISO(), expiresAt: addDays(30) });
      saveDb(db);
      return ok(res, { user: publicUser(newUser), token, provider: 'demo' });
    }
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();

      if (liveSupabaseAuth()) {
        try {
          const { profile, session } = await supabaseSignIn(email, String(body.password || ''));
          const supaUser = profileToLocalUser(profile);
          const existingIndex = db.users.findIndex(u => u.id === supaUser.id || u.email === supaUser.email);
          if (existingIndex >= 0) db.users[existingIndex] = { ...db.users[existingIndex], ...supaUser };
          else db.users.push({ ...supaUser, passwordHash: 'SUPABASE_AUTH_USER' });
          const token = crypto.randomBytes(32).toString('hex');
          db.sessions.push({ token, userId: supaUser.id, provider: 'supabase', supabaseAccessToken: session?.access_token || '', createdAt: nowISO(), expiresAt: session?.expires_at ? new Date(session.expires_at*1000).toISOString() : addDays(30) });
          saveDb(db);
          return ok(res, { user: publicUser(supaUser), token, provider: 'supabase' });
        } catch (e) { return fail(res, 401, e.message || 'Supabase login failed'); }
      }

      const found = db.users.find(u => u.email === email);
      if (!found || !verifyPassword(String(body.password || ''), found.passwordHash)) return fail(res, 401, 'Invalid email or password');
      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.push({ token, userId: found.id, provider: 'demo', createdAt: nowISO(), expiresAt: addDays(30) });
      saveDb(db);
      return ok(res, { user: publicUser(found), token, provider: 'demo' });
    }
    if (method === 'POST' && pathname === '/api/auth/logout') {
      const token = getToken(req);
      if (token) {
        const idx = db.sessions.findIndex(s => s.token === token);
        if (idx >= 0) db.sessions.splice(idx, 1);
        saveDb(db);
      }
      return ok(res, { message: 'Logged out' });
    }
    if (method === 'GET' && pathname === '/api/me') {
      if (!user) return ok(res, { user: null });
      return ok(res, { user: publicUser(user), subscription: activeSubFor(db, user.id) });
    }
    if (method === 'GET' && pathname === '/api/pricing') return ok(res, { plans: db.plans, coupons: db.coupons.filter(c=>c.active) });
    if (method === 'POST' && pathname === '/api/coupon/validate') {
      const body = await readBody(req);
      const coupon = db.coupons.find(c => c.active && c.code.toUpperCase() === String(body.code || '').toUpperCase());
      if (!coupon) return fail(res, 404, 'Coupon not found or inactive');
      return ok(res, { coupon });
    }
    if (method === 'GET' && pathname === '/api/payment/config') {
      return ok(res, { ...integrationStatus(), publicKeyId: RAZORPAY_KEY_ID || '', supportedCurrencies: ['INR','USD'], plans: db.plans });
    }
    if (method === 'POST' && pathname === '/api/create-razorpay-order') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const { plan, billing, currency, amount, discount, coupon } = calculateCheckoutAmount(db, body.planId || body.planCode, body.billingCycle || body.billing, body.currency || 'INR', body.couponCode || body.coupon);
      if (currency !== 'INR') return fail(res, 400, 'Razorpay checkout is enabled for INR only. USD can use Stripe placeholder later.');
      if (plan.code === 'FREE' || amount <= 0) {
        const sub = activateSubscription(db, u, plan, billing, currency, 0, 'FREE', 'free_plan');
        saveDb(db);
        return ok(res, { free: true, subscription: sub, message: 'Free plan activated.' });
      }
      const amountPaise = Math.round(amount * 100);
      if (DEMO_MODE || !razorpayReady()) {
        const order = { id: 'order_demo_' + crypto.randomBytes(8).toString('hex'), amount: amountPaise, currency, receipt: id('receipt') };
        const payment = { id: id('pay'), userId: u.id, planCode: plan.code, billing, currency, amount, amountPaise, discount, coupon: coupon?.code || '', provider: 'RAZORPAY_DEMO', status: 'PENDING', orderId: order.id, order_id: order.id, createdAt: nowISO(), note: 'Demo mode order. Add Razorpay keys and DEMO_MODE=false for live verification.' };
        db.payments.push(payment); saveDb(db);
        return ok(res, { order, key_id: RAZORPAY_KEY_ID || 'rzp_test_demo_key', plan, amount, discount, demoMode: true, message: 'Demo Razorpay order created. No real charge.' });
      }
      try {
        const Razorpay = require('razorpay');
        const instance = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
        const order = await instance.orders.create({ amount: amountPaise, currency: 'INR', receipt: id('receipt'), notes: { userId: u.id, planCode: plan.code, billing, coupon: coupon?.code || '' } });
        const payment = { id: id('pay'), userId: u.id, planCode: plan.code, billing, currency, amount, amountPaise, discount, coupon: coupon?.code || '', provider: 'RAZORPAY', status: 'PENDING', orderId: order.id, order_id: order.id, createdAt: nowISO() };
        db.payments.push(payment); saveDb(db);
        return ok(res, { order, key_id: RAZORPAY_KEY_ID, plan, amount, discount, demoMode: false });
      } catch (e) { return fail(res, 500, 'Razorpay order creation failed: ' + e.message); }
    }
    if (method === 'POST' && pathname === '/api/verify-razorpay-payment') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const orderId = body.razorpay_order_id || body.order_id;
      const paymentId = body.razorpay_payment_id || body.payment_id;
      const signature = body.razorpay_signature || body.signature;
      const record = db.payments.find(p => p.orderId === orderId || p.order_id === orderId);
      if (!record) return fail(res, 404, 'Pending order not found');
      if (record.status === 'SUCCESS') return ok(res, { payment: record, subscription: activeSubFor(db, record.userId), duplicate: true });
      let verified = false;
      if (record.provider === 'RAZORPAY_DEMO' || DEMO_MODE) {
        verified = String(paymentId || '').startsWith('pay_demo_') || body.demo === true;
      } else {
        if (!signature) return fail(res, 400, 'Payment signature missing');
        verified = verifyRazorpaySignature(orderId, paymentId, signature);
      }
      if (!verified) { record.status = 'FAILED'; record.failureReason = 'Signature verification failed'; record.updatedAt = nowISO(); saveDb(db); return fail(res, 400, 'Payment verification failed'); }
      const plan = db.plans.find(p => p.code === record.planCode);
      if (!plan) return fail(res, 404, 'Plan missing for payment');
      record.status = 'SUCCESS'; record.paymentId = paymentId; record.payment_id = paymentId; record.signature = signature || 'DEMO_VERIFIED'; record.verifiedAt = nowISO();
      const targetUser = db.users.find(x => x.id === record.userId) || u;
      const sub = activateSubscription(db, targetUser, plan, record.billing, record.currency, record.amount, record.provider, paymentId);
      saveDb(db);
      return ok(res, { payment: record, subscription: sub, successUrl: SUCCESS_URL });
    }
    if (method === 'POST' && pathname === '/api/razorpay/webhook') {
      const raw = await readRawBody(req);
      const signature = req.headers['x-razorpay-signature'];
      if (!DEMO_MODE && !verifyWebhookSignature(raw, signature)) return fail(res, 400, 'Invalid webhook signature');
      let payload = {}; try { payload = JSON.parse(raw || '{}'); } catch { return fail(res, 400, 'Invalid webhook JSON'); }
      const entity = payload.payload?.payment?.entity || payload.payload?.order?.entity || {};
      const orderId = entity.order_id || payload.payload?.order?.entity?.id || '';
      const paymentId = entity.id || '';
      let record = db.payments.find(p => p.orderId === orderId || p.order_id === orderId);
      if (!record) {
        record = { id: id('pay'), userId: '', provider: 'RAZORPAY_WEBHOOK', orderId, order_id: orderId, paymentId, payment_id: paymentId, amount: entity.amount ? Number(entity.amount)/100 : 0, currency: entity.currency || 'INR', status: 'WEBHOOK_RECEIVED', createdAt: nowISO() };
        db.payments.push(record);
      }
      record.raw_payload = payload; record.webhookEvent = payload.event; record.webhookAt = nowISO();
      if (payload.event === 'payment.captured') record.status = record.status === 'SUCCESS' ? 'SUCCESS' : 'CAPTURED_BY_WEBHOOK';
      if (payload.event === 'payment.failed') record.status = 'FAILED';
      saveDb(db);
      return ok(res, { received: true });
    }
    if (method === 'POST' && pathname === '/api/checkout') {
      const u = requireUser(req, res, db); if (!u) return;
      if (!DEMO_MODE && RAZORPAY_ENABLED) return fail(res, 400, 'Live mode active. Use Razorpay order creation and server verification checkout.');
      const body = await readBody(req);
      const plan = db.plans.find(p => p.code === String(body.planCode || '').toUpperCase());
      if (!plan) return fail(res, 404, 'Plan not found');
      const billing = String(body.billing || 'MONTHLY').toUpperCase();
      const currency = String(body.currency || u.currency || 'INR').toUpperCase();
      const amountKey = billing === 'ANNUAL' ? (currency === 'USD' ? 'annualUSD' : 'annualINR') : (currency === 'USD' ? 'monthlyUSD' : 'monthlyINR');
      let amount = Number(plan[amountKey] || 0);
      let discount = 0;
      if (body.coupon) {
        const coupon = db.coupons.find(c => c.active && c.code.toUpperCase() === String(body.coupon).toUpperCase());
        if (coupon) {
          if (coupon.type === 'PERCENT') discount = Math.round(amount * coupon.value / 100);
          if (coupon.type === 'FLAT_INR' && currency === 'INR') discount = coupon.value;
          amount = Math.max(0, amount - discount);
        }
      }
      const payment = { id: id('pay'), userId: u.id, planCode: plan.code, billing, currency, amount, discount, provider: currency === 'INR' ? 'RAZORPAY_PLACEHOLDER' : 'STRIPE_PLACEHOLDER', status: 'SUCCESS_PLACEHOLDER', createdAt: nowISO() };
      db.payments.push(payment);
      db.subscriptions = db.subscriptions.filter(s => !(s.userId === u.id && s.status === 'ACTIVE'));
      const sub = { id: id('sub'), userId: u.id, planCode: plan.code, billing, currency, status: 'ACTIVE', startedAt: nowISO(), expiresAt: addDays(billing === 'ANNUAL' ? 365 : 30), amount };
      db.subscriptions.push(sub);
      u.plan = plan.code;
      u.currency = currency;
      saveDb(db);
      return ok(res, { payment, subscription: sub, message: 'Subscription activated using integration-ready placeholder checkout.' });
    }

    if (method === 'GET' && pathname === '/api/dashboard') {
      const u = requireUser(req, res, db); if (!u) return;
      const sub = activeSubFor(db, u.id);
      const date = todayKey(u.timezone || db.settings.timezone);
      const usage = db.dailyUsage.find(x => x.userId === u.id && x.date === date) || { usedSeconds: 0 };
      const prospects = db.prospects.filter(p => p.userId === u.id);
      const tasks = db.userDmoLogs.filter(t => t.userId === u.id && t.date === date);
      const score = db.dmoTemplates.length ? Math.round(100 * tasks.filter(t=>t.done).length / db.dmoTemplates.length) : 0;
      return ok(res, {
        user: publicUser(u), subscription: sub, video: { usedSeconds: usage.usedSeconds || 0, leftSeconds: Math.max(0, 7200 - (usage.usedSeconds || 0)), date },
        counts: { prospects: prospects.length, scripts: db.scripts.length, courses: db.courses.length, serviceRequests: db.serviceRequests.filter(r => r.userId === u.id).length },
        dmoScore: score,
        nextFollowUps: prospects.filter(p => p.nextFollowUpDate && new Date(p.nextFollowUpDate) <= new Date(Date.now()+24*3600*1000))
      });
    }

    const simpleGets = {
      '/api/courses': 'courses', '/api/blogs': 'blogPosts', '/api/services': 'services', '/api/problems': 'problems', '/api/scripts': 'scripts', '/api/culture': 'culture', '/api/roadmap': 'roadmap', '/api/social-ideas': 'socialIdeas'
    };
    if (method === 'GET' && simpleGets[pathname]) {
      const list = db[simpleGets[pathname]].map(item => ({ ...item, locked: !canAccess(user, item.access) }));
      return ok(res, { items: list });
    }
    if (method === 'GET' && pathname === '/api/dmo') {
      const u = requireUser(req, res, db); if (!u) return;
      const date = todayKey(u.timezone || db.settings.timezone);
      const logs = db.userDmoLogs.filter(l => l.userId === u.id && l.date === date);
      return ok(res, { date, templates: db.dmoTemplates.map(t => ({...t, locked: !canAccess(u,t.access), done: !!logs.find(l => l.templateId === t.id && l.done)})) });
    }
    if (method === 'POST' && pathname === '/api/dmo/toggle') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const tpl = db.dmoTemplates.find(t => t.id === body.templateId);
      if (!tpl) return fail(res, 404, 'Task not found');
      if (!canAccess(u, tpl.access)) return fail(res, 403, 'Upgrade required for this task');
      const date = todayKey(u.timezone || db.settings.timezone);
      let log = db.userDmoLogs.find(l => l.userId === u.id && l.date === date && l.templateId === tpl.id);
      if (!log) { log = { id: id('dlog'), userId: u.id, date, templateId: tpl.id, done: false, updatedAt: nowISO() }; db.userDmoLogs.push(log); }
      log.done = !log.done; log.updatedAt = nowISO(); saveDb(db); return ok(res, { log });
    }

    if (method === 'GET' && pathname === '/api/prospects') {
      const u = requireUser(req, res, db); if (!u) return;
      return ok(res, { items: db.prospects.filter(p => p.userId === u.id) });
    }
    if (method === 'POST' && pathname === '/api/prospects') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const prospect = { id: id('lead'), userId: u.id, name: body.name || 'New Lead', phone: body.phone || '', email: body.email || '', city: body.city || '', source: body.source || 'Manual', interestLevel: body.interestLevel || 'Medium', notes: body.notes || '', nextFollowUpDate: body.nextFollowUpDate || '', reminderStatus: 'PENDING', status: body.status || 'New Lead', createdAt: nowISO(), updatedAt: nowISO() };
      db.prospects.push(prospect); saveDb(db); return ok(res, { item: prospect });
    }
    if (method === 'PUT' && parts[0] === 'api' && parts[1] === 'prospects' && parts[2]) {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const p = db.prospects.find(x => x.id === parts[2] && x.userId === u.id);
      if (!p) return fail(res, 404, 'Lead not found');
      Object.assign(p, body, { updatedAt: nowISO() }); saveDb(db); return ok(res, { item: p });
    }
    if (method === 'DELETE' && parts[0] === 'api' && parts[1] === 'prospects' && parts[2]) {
      const u = requireUser(req, res, db); if (!u) return;
      const before = db.prospects.length; db.prospects = db.prospects.filter(x => !(x.id === parts[2] && x.userId === u.id)); saveDb(db); return ok(res, { deleted: before - db.prospects.length });
    }

    if (method === 'POST' && pathname === '/api/service-request') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const request = { id: id('req'), userId: u.id, serviceId: body.serviceId || '', name: body.name || u.name, phone: body.phone || '', email: body.email || u.email, city: body.city || '', associateLevel: body.associateLevel || 'New', problem: body.problem || '', status: 'New', createdAt: nowISO(), updatedAt: nowISO() };
      db.serviceRequests.push(request); saveDb(db); return ok(res, { item: request });
    }

    if (method === 'GET' && pathname === '/api/videos') {
      const videos = db.videos.map(v => ({ ...v, locked: !canAccess(user, v.access) }));
      return ok(res, { items: videos });
    }
    if (method === 'GET' && pathname === '/api/video/usage') {
      const u = requireUser(req, res, db); if (!u) return;
      const date = todayKey(u.timezone || db.settings.timezone);
      let usage = db.dailyUsage.find(x => x.userId === u.id && x.date === date);
      if (!usage) usage = { id: id('usage'), userId: u.id, date, usedSeconds: 0, activeSessionId: null, lastHeartbeatAt: null };
      return ok(res, { usage, leftSeconds: Math.max(0, 7200 - (usage.usedSeconds || 0)) });
    }
    if (method === 'POST' && pathname === '/api/video/heartbeat') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const video = db.videos.find(v => v.id === body.videoId);
      if (!video) return fail(res, 404, 'Video not found');
      if (!canAccess(u, video.access)) return fail(res, 403, 'Upgrade required for this video');
      const sessionId = String(body.sessionId || crypto.randomBytes(8).toString('hex'));
      const date = todayKey(u.timezone || db.settings.timezone);
      let usage = db.dailyUsage.find(x => x.userId === u.id && x.date === date);
      if (!usage) { usage = { id: id('usage'), userId: u.id, date, usedSeconds: 0, activeSessionId: null, lastHeartbeatAt: null }; db.dailyUsage.push(usage); }
      const last = usage.lastHeartbeatAt ? new Date(usage.lastHeartbeatAt).getTime() : 0;
      const stale = !last || Date.now() - last > 35000;
      if (usage.activeSessionId && usage.activeSessionId !== sessionId && !stale) return fail(res, 409, 'Another video session is active. Close the other tab first.', { leftSeconds: Math.max(0, 7200 - usage.usedSeconds) });
      usage.activeSessionId = sessionId;
      usage.lastHeartbeatAt = nowISO();
      const incoming = Math.max(0, Math.min(20, Number(body.seconds || 0)));
      let added = 0;
      if (body.isPlaying && usage.usedSeconds < 7200) {
        added = Math.min(incoming, 7200 - usage.usedSeconds);
        usage.usedSeconds += added;
      }
      let prog = db.videoProgress.find(p => p.userId === u.id && p.videoId === video.id);
      if (!prog) { prog = { id: id('vprog'), userId: u.id, videoId: video.id, currentTime: 0, completed: false, updatedAt: nowISO() }; db.videoProgress.push(prog); }
      if (Number(body.currentTime) >= 0) prog.currentTime = Number(body.currentTime);
      prog.completed = !!body.completed || prog.completed;
      prog.updatedAt = nowISO();
      saveDb(db);
      return ok(res, { added, usage, leftSeconds: Math.max(0, 7200 - usage.usedSeconds), locked: usage.usedSeconds >= 7200, progress: prog });
    }
    if (method === 'GET' && parts[0] === 'api' && parts[1] === 'video' && parts[2] === 'progress') {
      const u = requireUser(req, res, db); if (!u) return;
      const videoId = new URL(req.url, `http://${req.headers.host}`).searchParams.get('videoId');
      const prog = db.videoProgress.find(p => p.userId === u.id && p.videoId === videoId) || null;
      return ok(res, { progress: prog });
    }



    // ================= FULL PRO MODULES: Team, Coach, Downloads, Recognition, Events =================
    if (method === 'GET' && pathname === '/api/team') {
      const u = requireUser(req, res, db); if (!u) return;
      const coachProfile = (db.coachProfiles || []).find(c => c.userId === (u.coachId || '') ) || (db.coachProfiles || [])[0] || null;
      const visibleMembers = (u.role === 'ADMIN' || String(u.role).includes('COACH'))
        ? (db.teamMembers || [])
        : (db.teamMembers || []).filter(m => m.userId === u.id || m.coachId === u.id || m.leaderId === u.id);
      const enrichMember = (m) => ({ ...m, user: publicUser((db.users || []).find(x=>x.id===m.userId)), coach: publicUser((db.users || []).find(x=>x.id===m.coachId)) });
      const members = visibleMembers.map(enrichMember);
      const tasks = (db.coachTasks || []).filter(t => u.role === 'ADMIN' || t.coachId === u.id || t.associateId === u.id).map(t=>({ ...t, coach: publicUser((db.users||[]).find(x=>x.id===t.coachId)), associate: publicUser((db.users||[]).find(x=>x.id===t.associateId)) }));
      const active = members.filter(m => String(m.status||'').toLowerCase()==='active').length;
      const avgDmo = members.length ? Math.round(members.reduce((a,b)=>a+Number(b.dmoScore||0),0)/members.length) : 0;
      const overdue = members.reduce((a,b)=>a+Number(b.overdue||0),0);
      const inactive = members.filter(m => new Date(m.lastActive||0).getTime() < Date.now() - 3*24*3600*1000);
      const teamHealthScore = Math.max(5, Math.min(100, Math.round((avgDmo*0.45) + ((members.length?active/members.length:0)*35) + (20 - Math.min(20, overdue*3)))));
      return ok(res, { coachProfile, members, tasks, notes: db.teamNotes || [], helpRequests: db.helpRequests || [], teamHealthScore, activeToday: active, inactiveAlerts: inactive, overdueFollowups: overdue });
    }
    if (method === 'POST' && pathname === '/api/team/task') {
      const u = requireUser(req, res, db); if (!u) return;
      if (!(u.role === 'ADMIN' || String(u.role).includes('COACH'))) return fail(res, 403, 'Coach role required to assign tasks');
      const body = await readBody(req);
      const task = { id: id('task'), coachId: u.id, associateId: body.associateId, title: body.title || 'Coach assigned task', description: body.description || '', status: 'Pending', dueDate: body.dueDate || '', createdAt: nowISO(), updatedAt: nowISO() };
      db.coachTasks = db.coachTasks || []; db.coachTasks.push(task); saveDb(db); return ok(res, { item: task });
    }
    if (method === 'PUT' && parts[0] === 'api' && parts[1] === 'team' && parts[2] === 'task' && parts[3]) {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const task = (db.coachTasks || []).find(t => t.id === parts[3] && (t.associateId === u.id || t.coachId === u.id || u.role === 'ADMIN'));
      if (!task) return fail(res, 404, 'Task not found');
      Object.assign(task, body, { updatedAt: nowISO() }); saveDb(db); return ok(res, { item: task });
    }
    if (method === 'POST' && pathname === '/api/team/help') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const coach = (db.teamMembers || []).find(m => m.userId === u.id)?.coachId || (db.coachProfiles || [])[0]?.userId || '';
      const request = { id: id('help'), userId: u.id, coachId: coach, title: body.title || 'Help request', message: body.message || '', priority: body.priority || 'Normal', status: 'Open', createdAt: nowISO(), updatedAt: nowISO() };
      db.helpRequests = db.helpRequests || []; db.helpRequests.push(request); saveDb(db); return ok(res, { item: request });
    }

    if (method === 'GET' && pathname === '/api/downloads') {
      const items = (db.downloadItems || []).map(d => ({ ...d, locked: !canAccess(user, d.access), downloadCount: (db.downloadLogs || []).filter(l=>l.itemId===d.id).length }));
      return ok(res, { items, logs: user ? (db.downloadLogs || []).filter(l=>l.userId===user.id) : [] });
    }
    if (method === 'POST' && parts[0] === 'api' && parts[1] === 'downloads' && parts[2] && parts[3] === 'download') {
      const u = requireUser(req, res, db); if (!u) return;
      const item = (db.downloadItems || []).find(d => d.id === parts[2]);
      if (!item) return fail(res, 404, 'Download item not found');
      if (!canAccess(u, item.access)) return fail(res, 403, 'Upgrade to unlock this download');
      const log = { id: id('dlog'), userId: u.id, itemId: item.id, itemTitle: item.title, watermarkText: item.watermark ? `Downloaded by: ${u.name} | Date: ${todayKey(u.timezone || 'Asia/Kolkata')} | Platform: SNIPEX Associate Hub` : '', downloadedAt: nowISO() };
      db.downloadLogs = db.downloadLogs || []; db.downloadLogs.push(log); item.downloads = Number(item.downloads||0)+1; saveDb(db); return ok(res, { item, log, url: item.url || '#' });
    }

    if (method === 'GET' && pathname === '/api/customer-care') {
      const u = requireUser(req, res, db); if (!u) return;
      return ok(res, { items: (db.customerCare || []).filter(c => c.userId === u.id || u.role === 'ADMIN') });
    }
    if (method === 'POST' && pathname === '/api/customer-care') {
      const u = requireUser(req, res, db); if (!u) return;
      const body = await readBody(req);
      const item = { id: id('cust'), userId: u.id, customerName: body.customerName || 'Customer', phone: body.phone || '', productInterest: body.productInterest || '', purchaseDate: body.purchaseDate || '', feedbackDate: body.feedbackDate || '', reorderReminder: body.reorderReminder || '', status: body.status || 'Care Follow-up', notes: body.notes || '', createdAt: nowISO(), updatedAt: nowISO() };
      db.customerCare = db.customerCare || []; db.customerCare.push(item); saveDb(db); return ok(res, { item });
    }
    if (method === 'PUT' && parts[0] === 'api' && parts[1] === 'customer-care' && parts[2]) {
      const u = requireUser(req, res, db); if (!u) return;
      const item = (db.customerCare || []).find(c => c.id === parts[2] && (c.userId === u.id || u.role === 'ADMIN'));
      if (!item) return fail(res, 404, 'Customer record not found');
      const body = await readBody(req); Object.assign(item, body, { updatedAt: nowISO() }); saveDb(db); return ok(res, { item });
    }

    if (method === 'GET' && pathname === '/api/finder') {
      return ok(res, { tips: db.finderTips || [], categories: ['Student','Homemaker','Fitness lover','Job seeker','Part-time income seeker','Existing customer','Friend/family','Instagram follower','Local business contact','Wellness interest contact'] });
    }

    if (method === 'GET' && pathname === '/api/events') {
      const items = (db.events || []).map(e => ({ ...e, locked: !canAccess(user, e.access), registeredCount: (e.registered||[]).length, attendedCount: (e.attended||[]).length, registered: !!(user && (e.registered||[]).includes(user.id)) }));
      return ok(res, { items });
    }
    if (method === 'POST' && parts[0] === 'api' && parts[1] === 'events' && parts[2] && parts[3] === 'register') {
      const u = requireUser(req, res, db); if (!u) return;
      const event = (db.events || []).find(e => e.id === parts[2]);
      if (!event) return fail(res, 404, 'Event not found');
      if (!canAccess(u, event.access)) return fail(res, 403, 'Upgrade to register for this event');
      event.registered = event.registered || []; if (!event.registered.includes(u.id)) event.registered.push(u.id);
      const attendance = { id: id('evtatt'), userId: u.id, eventId: event.id, status: 'Registered', createdAt: nowISO(), updatedAt: nowISO() };
      db.eventAttendance = db.eventAttendance || []; db.eventAttendance.push(attendance); saveDb(db); return ok(res, { event, attendance });
    }

    if (method === 'GET' && pathname === '/api/recognition') {
      const u = user;
      const awards = (db.recognitionAwards || []).map(a=>({ ...a, user: publicUser((db.users||[]).find(x=>x.id===a.userId)), approvedByUser: publicUser((db.users||[]).find(x=>x.id===a.approvedBy)) }));
      const mine = u ? awards.filter(a=>a.userId===u.id) : [];
      const entries = u ? (db.performanceEntries || []).filter(e=>e.userId===u.id || u.role==='ADMIN') : [];
      return ok(res, { rules: db.qualifierRules || [], badges: db.recognitionBadges || [], awards, mine, entries });
    }
    if (method === 'POST' && pathname === '/api/performance') {
      const u = requireUser(req, res, db); if (!u) return;
      const b = await readBody(req);
      const entry = { id: id('perf'), userId: u.id, period: b.period || 'Weekly', date: b.date || todayKey(u.timezone || 'Asia/Kolkata'), prospectsContacted: Number(b.prospectsContacted||0), followupsCompleted: Number(b.followupsCompleted||0), customersAdded: Number(b.customersAdded||0), customerCareMessages: Number(b.customerCareMessages||0), trainingVideosCompleted: Number(b.trainingVideosCompleted||0), downloadsCompleted: Number(b.downloadsCompleted||0), eventsAttended: Number(b.eventsAttended||0), newAssociatesOnboarded: Number(b.newAssociatesOnboarded||0), dmoCompleted: Number(b.dmoCompleted||0), socialPostsCompleted: Number(b.socialPostsCompleted||0), coachTasksCompleted: Number(b.coachTasksCompleted||0), notes: b.notes || '', proofUrl: b.proofUrl || '', status: 'Submitted', createdAt: nowISO(), updatedAt: nowISO() };
      db.performanceEntries = db.performanceEntries || []; db.performanceEntries.push(entry); saveDb(db); return ok(res, { item: entry });
    }
    if (method === 'POST' && pathname === '/api/recognition/evaluate') {
      const u = requireUser(req, res, db); if (!u) return;
      const entries = (db.performanceEntries || []).filter(e=>e.userId===u.id);
      const totals = entries.reduce((a,e)=>{ ['prospectsContacted','followupsCompleted','trainingVideosCompleted','downloadsCompleted','eventsAttended','dmoCompleted','newAssociatesOnboarded','coachTasksCompleted'].forEach(k=>a[k]=(a[k]||0)+Number(e[k]||0)); return a; },{});
      const recommendations = (db.qualifierRules||[]).map(r=>{
        const missing=[];
        if ((totals.dmoCompleted||0) < Number(r.requiredDmo||0)) missing.push(`${Number(r.requiredDmo||0)-(totals.dmoCompleted||0)} more DMO days`);
        if ((totals.prospectsContacted||0) < Number(r.requiredProspects||0)) missing.push(`${Number(r.requiredProspects||0)-(totals.prospectsContacted||0)} prospects`);
        if ((totals.followupsCompleted||0) < Number(r.requiredFollowups||0)) missing.push(`${Number(r.requiredFollowups||0)-(totals.followupsCompleted||0)} follow-ups`);
        if ((totals.trainingVideosCompleted||0) < Number(r.requiredTraining||0)) missing.push(`${Number(r.requiredTraining||0)-(totals.trainingVideosCompleted||0)} training videos`);
        if ((totals.downloadsCompleted||0) < Number(r.requiredDownloads||0)) missing.push(`${Number(r.requiredDownloads||0)-(totals.downloadsCompleted||0)} downloads`);
        if ((totals.eventsAttended||0) < Number(r.requiredEvents||0)) missing.push(`${Number(r.requiredEvents||0)-(totals.eventsAttended||0)} event attendance`);
        const totalReq = Number(r.requiredDmo||0)+Number(r.requiredProspects||0)+Number(r.requiredFollowups||0)+Number(r.requiredTraining||0)+Number(r.requiredDownloads||0)+Number(r.requiredEvents||0) || 1;
        const done = Math.min(totalReq, (totals.dmoCompleted||0)+(totals.prospectsContacted||0)+(totals.followupsCompleted||0)+(totals.trainingVideosCompleted||0)+(totals.downloadsCompleted||0)+(totals.eventsAttended||0));
        return { rule: r, qualified: missing.length===0, progress: Math.round(done/totalReq*100), missing };
      });
      return ok(res, { totals, recommendations });
    }
    if (method === 'POST' && parts[0] === 'api' && parts[1] === 'admin' && parts[2] === 'recognition' && parts[3] === 'approve') {
      const u = requireAdmin(req, res, db); if (!u) return;
      const b = await readBody(req);
      const target = (db.users||[]).find(x=>x.id===b.userId || x.email===b.email);
      if (!target) return fail(res, 404, 'User not found');
      const award = { id: id('award'), userId: target.id, badgeName: b.badgeName || 'Coach Approved Achiever', qualifierName: b.qualifierName || 'SNIPEX Coach Approved Achiever', status: 'Approved', approvedBy: u.id, awardedAt: nowISO(), safeLine: 'Recognized for consistency, learning, training completion, and activity discipline on SNIPEX Associate Hub.', createdAt: nowISO(), updatedAt: nowISO() };
      db.recognitionAwards = db.recognitionAwards || []; db.recognitionAwards.push(award);
      db.approvalLogs = db.approvalLogs || []; db.approvalLogs.push({ id: id('appr'), awardId: award.id, action: 'Approved', by: u.id, note: b.note || '', createdAt: nowISO() });
      saveDb(db); return ok(res, { award });
    }
    if (method === 'GET' && pathname === '/api/admin/uploads') {
      const u = requireAdmin(req, res, db); if (!u) return;
      return ok(res, { uploads: db.uploads || [], downloads: db.downloadItems || [], logs: db.downloadLogs || [] });
    }

    if (method === 'GET' && pathname === '/api/admin/payments') {
      const u = requireAdmin(req, res, db); if (!u) return;
      const rows = (db.payments || []).slice().reverse().map(p => ({ ...p, user: publicUser(db.users.find(x => x.id === p.userId)) }));
      return ok(res, { items: rows, integrations: integrationStatus() });
    }
    if (method === 'GET' && pathname === '/api/admin/integration-status') {
      const u = requireAdmin(req, res, db); if (!u) return;
      return ok(res, { integrations: integrationStatus() });
    }
    if (method === 'GET' && pathname === '/api/admin/stats') {
      const u = requireAdmin(req, res, db); if (!u) return;
      return ok(res, { stats: {
        totalUsers: db.users.length,
        activeSubscriptions: db.subscriptions.filter(s=>s.status==='ACTIVE' && new Date(s.expiresAt)>new Date()).length,
        expiredSubscriptions: db.subscriptions.filter(s=>new Date(s.expiresAt)<=new Date()).length,
        revenueINR: db.payments.filter(p=>p.currency==='INR').reduce((a,b)=>a+b.amount,0),
        revenueUSD: db.payments.filter(p=>p.currency==='USD').reduce((a,b)=>a+b.amount,0),
        serviceRequests: db.serviceRequests.length,
        blogs: db.blogPosts.length,
        courses: db.courses.length,
        videoUsageLogs: db.dailyUsage.length
      }});
    }
    if (method === 'GET' && pathname === '/api/admin/all') {
      const u = requireAdmin(req, res, db); if (!u) return;
      const safe = clone(db); safe.users = safe.users.map(publicUser); safe.sessions = [];
      return ok(res, { db: safe });
    }
    if (method === 'POST' && pathname === '/api/admin/entity') {
      const u = requireAdmin(req, res, db); if (!u) return;
      const body = await readBody(req);
      const allowed = ['videos','courses','blogPosts','services','problems','scripts','culture','roadmap','dmoTemplates','coupons','testimonials','faqs','plans','socialIdeas'];
      if (!allowed.includes(body.entity)) return fail(res, 400, 'Unsupported entity');
      const item = { id: id(body.entity.slice(0,4)), ...body.item, createdAt: nowISO(), updatedAt: nowISO() };
      if (!item.slug && item.title) item.slug = slugify(item.title);
      db[body.entity].push(item); saveDb(db); return ok(res, { item });
    }
    if (method === 'PUT' && pathname === '/api/admin/settings') {
      const u = requireAdmin(req, res, db); if (!u) return;
      const body = await readBody(req);
      db.settings = { ...db.settings, ...body }; saveDb(db); return ok(res, { settings: db.settings });
    }
    if (method === 'POST' && pathname === '/api/admin/reset-video') {
      const u = requireAdmin(req, res, db); if (!u) return;
      const body = await readBody(req);
      const target = db.users.find(x => x.email === body.email || x.id === body.userId);
      if (!target) return fail(res, 404, 'User not found');
      const date = body.date || todayKey(target.timezone || db.settings.timezone);
      db.dailyUsage = db.dailyUsage.filter(x => !(x.userId === target.id && x.date === date)); saveDb(db); return ok(res, { message: 'Video time reset', date, user: publicUser(target) });
    }
    if (method === 'POST' && pathname === '/api/admin/upload') {
      const u = requireAdmin(req, res, db); if (!u) return;
      const body = await readBody(req);
      if (!body.fileName || !body.dataBase64) return fail(res, 400, 'fileName and dataBase64 required');
      const safeName = `${Date.now()}_${sanitizeFileName(body.fileName)}`;
      const filePath = path.join(UPLOADS, safeName);
      const data = String(body.dataBase64).split(',').pop();
      fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
      const upload = { id: id('upl'), fileName: safeName, originalName: body.fileName, mimeType: body.mimeType || 'application/octet-stream', url: `/uploads/${safeName}`, createdAt: nowISO(), uploadedBy: u.id };
      db.uploads.push(upload); saveDb(db); return ok(res, { upload });
    }
    if (method === 'GET' && pathname === '/api/export/prospects.csv') {
      const u = requireUser(req, res, db); if (!u) return;
      const rows = db.prospects.filter(p => p.userId === u.id);
      const header = ['Name','Phone','Email','City','Source','Interest','Status','Next Follow-up','Notes'];
      const csv = [header.join(',')].concat(rows.map(p => [p.name,p.phone,p.email,p.city,p.source,p.interestLevel,p.status,p.nextFollowUpDate,p.notes].map(v => `"${String(v||'').replace(/"/g,'""')}"`).join(','))).join('\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="snipex-prospects.csv"' }); res.end(csv); return;
    }

    return fail(res, 404, 'API route not found');
  } catch (e) {
    console.error(e);
    return fail(res, 500, e.message || 'Server error');
  }
}

function serveStatic(req, res, pathname) {
  let filePath;
  if (pathname.startsWith('/uploads/')) filePath = path.join(ROOT, pathname);
  else filePath = path.join(PUBLIC, pathname === '/' ? 'index.html' : pathname);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(PUBLIC) && !resolved.startsWith(UPLOADS)) { res.writeHead(403); res.end('Forbidden'); return; }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) filePath = path.join(PUBLIC, 'index.html');
  const ext = path.extname(filePath).toLowerCase();
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.xml': 'application/xml' };
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

if (!fs.existsSync(DB_PATH)) saveDb(defaultDb());
const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = decodeURIComponent(parsed.pathname);
  if (pathname.startsWith('/api/')) return handleApi(req, res, pathname);
  return serveStatic(req, res, pathname);
});
server.listen(PORT, () => {
  console.log('====================================================');
  console.log(' SNIPEX Associate Hub running');
  console.log(` URL: http://localhost:${PORT}`);
  console.log(` Admin: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log(' Demo: associate@snipex.local / Associate@123');
  console.log('====================================================');
});
