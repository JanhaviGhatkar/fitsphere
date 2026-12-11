import { PAGE_SIZE } from "../../config/constants.js";

// Reads ?page= and ?limit= safely
export const getPaging = (query = {}, defaultLimit = PAGE_SIZE) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

// Shape returned by every list service: { items, page, limit, total, pages }
export const paged = (items, total, { page, limit }) => ({
  items,
  total,
  page,
  limit,
  pages: Math.max(1, Math.ceil(total / limit)),
});

// Escape % and _ so user input can't act as SQL LIKE wildcards
export const likeTerm = (q = "") => `%${String(q).trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
