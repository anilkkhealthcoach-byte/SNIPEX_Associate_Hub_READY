const rank = { free: 0, starter: 1, growth: 2, leader: 3, admin: 99 };
function hasAccess(userPlan = 'free', requiredPlan = 'free') {
  return (rank[String(userPlan).toLowerCase()] ?? 0) >= (rank[String(requiredPlan).toLowerCase()] ?? 0);
}
function isAdmin(profile) {
  return String(profile?.role || '').toLowerCase() === 'admin';
}
module.exports = { hasAccess, isAdmin };
