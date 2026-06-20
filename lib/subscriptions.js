function expiryForBilling(billing = 'MONTHLY') {
  const d = new Date();
  if (String(billing).toUpperCase() === 'ANNUAL') d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}
module.exports = { expiryForBilling };
