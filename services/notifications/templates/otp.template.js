import { ENV } from "../../../config/constants.js";

const escape = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * Login OTP email (inline styles - email clients ignore <style> blocks).
 */
export const otpEmail = ({ name, code, minutes }) => {
  const app = ENV.APP_NAME;
  const subject = `${code} is your ${app} sign-in code`;

  const text = [
    `Hi ${name || "there"},`,
    "",
    `Your ${app} sign-in code is ${code}.`,
    `It expires in ${minutes} minutes and can be used once.`,
    "",
    "If you didn't try to sign in, you can ignore this email. Never share this code with anyone, including gym staff.",
  ].join("\n");

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f5f6f8;font-family:Arial,Helvetica,sans-serif;color:#101828">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f8;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e4e7ec;border-radius:14px;overflow:hidden">
        <tr><td style="background:#0b1220;padding:20px 28px;font-size:20px;font-weight:800;color:#ffffff">
          Fit<span style="color:#c5f04a">Sphere</span>
        </td></tr>
        <tr><td style="padding:28px">
          <p style="margin:0 0 12px;font-size:15px">Hi ${escape(name || "there")},</p>
          <p style="margin:0 0 20px;font-size:15px;color:#475467">Use this code to sign in to ${escape(app)}:</p>
          <div style="font-size:34px;font-weight:800;letter-spacing:10px;text-align:center;padding:16px;background:#f3fbd9;border:1px solid #dcef9f;border-radius:10px;color:#0b1220">${escape(code)}</div>
          <p style="margin:20px 0 0;font-size:13px;color:#475467">It expires in <strong>${minutes} minutes</strong> and can be used once.</p>
          <p style="margin:12px 0 0;font-size:13px;color:#98a2b3">If you didn't try to sign in, ignore this email. Never share this code with anyone, including gym staff.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  return { subject, text, html };
};

export const otpSms = ({ code, minutes }) =>
  `${code} is your ${ENV.APP_NAME} sign-in code. Valid for ${minutes} min. Do not share it with anyone.`;
