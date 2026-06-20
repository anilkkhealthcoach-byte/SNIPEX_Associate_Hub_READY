function demoMode() {
  return String(process.env.DEMO_MODE || 'true').toLowerCase() !== 'false';
}
function authProvider() {
  return process.env.AUTH_PROVIDER || (demoMode() ? 'demo' : 'supabase');
}
module.exports = { demoMode, authProvider };
