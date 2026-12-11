/**
 * Adds res.page(view, locals, layout) — renders a view inside a layout.
 *
 *   res.page("admin/dashboard", { title: "Dashboard" }, "admin");
 *
 * The view's HTML is passed to the layout as `body`.
 * Pages that don't need the app shell (login, errors) use plain res.render().
 */
export const renderPage = (req, res, next) => {
  res.page = (view, locals = {}, layout = "main") => {
    // originalUrl, not req.path: inside a sub-router req.path is relative ("/new")
    const data = { currentPath: req.originalUrl.split("?")[0], ...locals };
    res.render(view, data, (err, body) => {
      if (err) return next(err);
      res.render(`layouts/${layout}`, { ...data, body }, (layoutErr, html) => {
        if (layoutErr) return next(layoutErr);
        res.send(html);
      });
    });
  };
  next();
};

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "FS";

export const roleLabel = (role = "") =>
  role
    .toLowerCase()
    .split("_")
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(" ");

// "very_active" -> "Very active"
export const labelize = (value = "") => {
  const s = String(value || "").replace(/_/g, " ").trim();
  return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : "";
};

// 12500 -> "₹12,500" ; 999.5 -> "₹999.50"
export const money = (value) => {
  const n = Number(value || 0);
  return `₹${n.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

// "2026-12-10" or Date -> "10 Dec 2026"
export const fmtDate = (value) => {
  if (!value) return "—";
  const d = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// Age in years from a "YYYY-MM-DD" date of birth
export const ageFrom = (dob) => {
  if (!dob) return null;
  const birth = new Date(`${String(dob).slice(0, 10)}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
};

// Membership badge: { label, tone } for lists and profiles
export const membershipBadge = (membership, isActive = true) => {
  if (!isActive) return { label: "Deactivated", tone: "muted" };
  if (!membership) return { label: "No plan", tone: "muted" };
  if (membership.status === "active" && membership.expiringSoon) {
    return { label: `Expires in ${membership.daysLeft}d`, tone: "warning" };
  }
  const map = {
    active: { label: "Active", tone: "success" },
    upcoming: { label: "Starts soon", tone: "info" },
    expired: { label: "Expired", tone: "danger" },
    cancelled: { label: "Cancelled", tone: "muted" },
  };
  return map[membership.status] || { label: membership.status, tone: "muted" };
};

// Builds a list URL keeping current filters: pageUrl("/admin/members", query, { page: 2 })
export const pageUrl = (base, query = {}, changes = {}) => {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...query, ...changes })) {
    if (v !== undefined && v !== null && v !== "") params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
};

// Facility category -> label + icon, in display order
export const FACILITY_CATEGORY_INFO = {
  fitness: { label: "Fitness", icon: "dumbbell" },
  wellness: { label: "Wellness & spa", icon: "flame" },
  aquatic: { label: "Pool & aquatics", icon: "pool" },
  sports: { label: "Sports courts & turfs", icon: "trophy" },
  mind_body: { label: "Mind & body", icon: "leaf" },
  amenity: { label: "Amenities", icon: "box" },
};

// "Included" or "₹400 / hour"
export const facilityPrice = (facility) =>
  facility && facility.pricingType === "hourly" && facility.hourlyRate !== null && facility.hourlyRate !== undefined
    ? `${money(facility.hourlyRate)} / hour`
    : "Included";
