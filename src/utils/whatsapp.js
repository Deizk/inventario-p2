function normalizePhoneForWhatsApp(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';

  // Los celulares colombianos de 10 digitos necesitan el indicativo 57 en wa.me.
  if (digits.length === 10) digits = `57${digits}`;

  return digits;
}

function buildWhatsAppUrl(phone, message) {
  const number = normalizePhoneForWhatsApp(phone);
  if (!number) return '';

  const text = String(message || '').trim();
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${number}${query}`;
}

module.exports = { normalizePhoneForWhatsApp, buildWhatsAppUrl };
