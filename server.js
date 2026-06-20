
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
function sanitizeFileName(name) { return path.basename(String(name || 'upload.bin')).replace(/[^a-zA-Z0-9._-]/g, '_'); }

async function handleApi(req, res, pathname) {
  const db = loadDb();
  const method = req.method;
  const user = getUser(req, db);
  const parts = routeParts(pathname);

  try {
    if (method === 'GET' && pathname === '/api/health') return ok(res, { name: db.settings.platformName, time: nowISO(), status: 'running' });
    if (method === 'GET' && pathname === '/api/bootstrap') {
      return ok(res, {
        settings: db.settings,
        disclaimer: DISCLAIMER,
        plans: db.plans,
        testimonials: db.testimonials,
        faqs: db.faqs,
        stats: { courses: db.courses.length, scripts: db.scripts.length, problems: db.problems.length, services: db.services.length },
        user: publicUser(user)
      });
    }
    if (method === 'POST' && pathname === '/api/auth/register') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || 'New Associate').trim();
      if (!email.includes('@') || password.length < 6) return fail(res, 400, 'Valid email and 6+ character password required');
      if (db.users.some(u => u.email === email)) return fail(res, 409, 'Email already registered');
      const newUser = { id: id('usr'), name, email, passwordHash: hashPassword(password), role: 'USER', plan: 'FREE', currency: body.currency || 'INR', timezone: body.timezone || 'Asia/Kolkata', createdAt: nowISO(), favorites: [] };
      db.users.push(newUser);
      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.push({ token, userId: newUser.id, createdAt: nowISO(), expiresAt: addDays(30) });
      saveDb(db);
      return ok(res, { user: publicUser(newUser), token });
    }
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const found = db.users.find(u => u.email === email);
      if (!found || !verifyPassword(String(body.password || ''), found.passwordHash)) return fail(res, 401, 'Invalid email or password');
      const token = crypto.randomBytes(32).toString('hex');
      db.sessions.push({ token, userId: found.id, createdAt: nowISO(), expiresAt: addDays(30) });
      saveDb(db);
      return ok(res, { user: publicUser(found), token });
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
    if (method === 'POST' && pathname === '/api/checkout') {
      const u = requireUser(req, res, db); if (!u) return;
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
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };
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
