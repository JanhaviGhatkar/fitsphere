/*
 * Website: the signed-in user's own account (any role).
 *   GET  /account/password   change password (forced after a temporary password)
 *   POST /account/password
 */
import { ROLE_HOME } from "../../config/constants.js";
import { createSession, findLoginUser } from "../../services/auth/auth.service.js";
import { changePassword } from "../../services/users/account.service.js";
import { setAuthCookie } from "../../utils/helpers/authCookie.js";
import { validateBody } from "../../utils/helpers/validate.js";
import { changePasswordSchema } from "../../validators/auth/password.validator.js";

const render = (req, res, extra = {}, status = 200) =>
  res.status(status).render("account/password", {
    title: "Change password",
    forced: Boolean(req.user.mcp),
    homeUrl: ROLE_HOME[req.user.role] || "/",
    errors: {},
    error: null,
    ...extra,
  });

const toFieldErrors = (errors) =>
  Object.fromEntries(errors.map((e) => [e.field, e.message]));

export const showChangePassword = (req, res) => render(req, res);

export const submitChangePassword = async (req, res, next) => {
  const { value, errors } = validateBody(changePasswordSchema, req.body);
  if (errors) return render(req, res, { errors: toFieldErrors(errors) }, 400);

  try {
    await changePassword(req.user.id, value);

    // Fresh token without the "must change password" mark (browser-session cookie)
    const user = await findLoginUser(req.user.email);
    const session = await createSession(user, "password-change");
    setAuthCookie(res, session.token, false);

    req.flash("success", "Your password has been updated.");
    return res.redirect(session.redirectTo);
  } catch (error) {
    if (error.field) return render(req, res, { errors: { [error.field]: error.message } }, error.statusCode);
    if (error.statusCode && error.statusCode < 500) return render(req, res, { error: error.message }, error.statusCode);
    return next(error);
  }
};
