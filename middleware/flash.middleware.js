// One-time messages that survive a redirect:
//   req.flash("success", "Member onboarded")  ->  res.redirect(...)
// The next page gets them as `flash` = { success, error }.
// Stored in a short-lived httpOnly cookie (no session store needed).
// Never put secrets in a flash message.

const COOKIE = "fs_flash";

export const flash = (req, res, next) => {
  let incoming = null;
  const raw = req.cookies?.[COOKIE];
  if (raw) {
    try {
      incoming = JSON.parse(raw);
    } catch {
      incoming = null;
    }
    res.clearCookie(COOKIE, { path: "/" });
  }
  res.locals.flash = incoming || {};

  req.flash = (type, message) => {
    res.cookie(COOKIE, JSON.stringify({ [type]: String(message).slice(0, 500) }), {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 1000,
      path: "/",
    });
  };
  next();
};
