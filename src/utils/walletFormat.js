export const formatPrice = (paise, currency = 'INR') => {
  const amount = (paise || 0) / 100;
  const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return currency === 'INR' ? `₹${text}` : `${text} ${currency}`;
};

export const formatDay = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const periodLabel = (days) => {
  if (days >= 365 && days % 365 === 0) return days === 365 ? 'year' : `${days / 365} years`;
  if (days % 30 === 0) return days === 30 ? 'month' : `${days / 30} months`;
  return `${days} days`;
};

export const errorDetail = (e, fallback) => {
  const detail = e?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (!e?.response) return 'No internet connection. Please try again.';
  return fallback;
};
