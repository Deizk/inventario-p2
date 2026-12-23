function formatCurrency(value) {
  const locale = process.env.LOCALE || 'es-CO';
  const currency = process.env.CURRENCY || 'COP';
  const amount = Number(value) || 0;

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0
    }).format(amount);
  } catch (error) {
    return `$${amount.toLocaleString('es-CO')}`;
  }
}

function formatDate(value) {
  const locale = process.env.LOCALE || 'es-CO';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(date);
  } catch (error) {
    return date.toISOString();
  }
}

function formatNumber(value) {
  const locale = process.env.LOCALE || 'es-CO';
  return new Intl.NumberFormat(locale).format(Number(value) || 0);
}

module.exports = { formatCurrency, formatDate, formatNumber };
