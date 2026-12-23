function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getPagination(query, total, perPage = 8) {
  const requested = parseInt(query.page, 10);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, Number.isNaN(requested) ? 1 : requested), pages);

  return {
    page,
    pages,
    perPage,
    total,
    skip: (page - 1) * perPage,
    hasPrev: page > 1,
    hasNext: page < pages
  };
}

function buildExtraQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      search.set(key, String(value).trim());
    }
  });
  const query = search.toString();
  return query ? `&${query}` : '';
}

module.exports = { escapeRegex, getPagination, buildExtraQuery };
