import { ENV } from "../../../config/constants.js";

const escape = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * Welcome email with login details and the temporary password.
 * @param {{ name, email, tempPassword, roleLabel, code, isReset }} data
 */
export const welcomeEmail = ({ name, email, tempPassword, roleLabel, code, isReset = false }) => {
  const app = ENV.APP_NAME;
  const loginUrl = `${ENV.APP_URL}/login`;
  const subject = isReset ? `Your new ${app} password` : `Welcome to ${app} - your login details`;
  const intro = isReset
    ? `Your ${app} password has been reset by the gym. Use the temporary password below to sign in.`
    : `Your ${app} ${roleLabel.toLowerCase()} account is ready.${code ? ` Your ID is ${code}.` : ""}`;

  const text = [
    `Hi ${name},`,
    "",
    intro,
    "",
    `Sign in: ${loginUrl}`,
    `Email: ${email}`,
    `Temporary password: ${tempPassword}`,
    "",
    "You'll be asked to set your own password the first time you sign in.",
    "You can also sign in with a one-time code sent to your email.",
  ].join("\n");

  const row = (label, value, mono = false) =>
    `<tr><td style="padding:8px 0;color:#475467;font-size:14px;width:150px">${label}</td><td style="padding:8px 0;font-size:14px;font-weight:700;${mono ? "font-family:Consolas,Menlo,monospace;letter-spacing:1px;" : ""}">${escape(value)}</td></tr>`;

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;color:#101828">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f8;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e4e7ec;border-radius:14px;overflow:hidden">
        <tr><td style="background:#0b1220;padding:20px 28px;font-size:20px;font-weight:800;color:#ffffff">
          Fit<span style="color:#c5f04a">Sphere</span>
        </td></tr>
        <tr><td style="padding:28px">
          <p style="margin:0 0 12px;font-size:16px;font-weight:700">Hi ${escape(name)},</p>
          <p style="margin:0 0 20px;font-size:15px;color:#475467">${escape(intro)}</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e4e7ec;border-radius:10px;padding:8px 16px">
            ${code && !isReset ? row("Member / staff ID", code) : ""}
            ${row("Email", email)}
            ${row("Temporary password", tempPassword, true)}
          </table>
          <p style="margin:24px 0">
            <a href="${loginUrl}" style="display:inline-block;background:#0b1220;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:8px">Sign in to ${escape(app)}</a>
          </p>
          <p style="margin:0;font-size:13px;color:#475467">You'll be asked to set your own password the first time you sign in. You can also sign in with a one-time code sent to this email.</p>
          <p style="margin:12px 0 0;font-size:13px;color:#98a2b3">Didn't expect this email? Contact the gym front desk.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject, text, html };
};
