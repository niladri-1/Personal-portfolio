const ok = (res, data, meta) =>
  res.status(200).json({ success: true, data, ...(meta ? { meta } : {}) });

const created = (res, data) => res.status(201).json({ success: true, data });

const message = (res, text, status = 200) =>
  res.status(status).json({ success: true, message: text });

const parsePagination = (query, { defaultLimit = 20, maxLimit = 100 } = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};

const paginated = (res, data, { page, limit, total }) =>
  ok(res, data, { page, limit, total, pages: Math.ceil(total / limit) });

module.exports = { ok, created, message, parsePagination, paginated };
