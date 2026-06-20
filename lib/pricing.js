function getAmount(plan, billing = 'MONTHLY', currency = 'INR') {
  const key = String(billing).toUpperCase() === 'ANNUAL'
    ? (String(currency).toUpperCase() === 'USD' ? 'annualUSD' : 'annualINR')
    : (String(currency).toUpperCase() === 'USD' ? 'monthlyUSD' : 'monthlyINR');
  return Number(plan[key] || 0);
}
module.exports = { getAmount };
