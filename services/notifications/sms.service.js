import { ENV } from "../../config/constants.js";
import { logger } from "../../utils/logger/logger.js";

/*
 * SMS_DRIVER=none -> SMS off; OTPs go to the user's email instead
 * SMS_DRIVER=log  -> prints the SMS to the console (local development only)
 *
 * To go live, add a provider below (MSG91, Twilio, Gupshup...) and set SMS_DRIVER to it.
 * Indian numbers need a DLT-registered sender ID and OTP template.
 */
const drivers = {
  log: async ({ to, text }) => {
    logger.info(`[sms:log] To: ${to} | ${text}`);
  },

  // Example shape for a provider - fill in once the account is ready:
  // msg91: async ({ to, otp }) => {
  //   const res = await fetch("https://control.msg91.com/api/v5/otp", {
  //     method: "POST",
  //     headers: { authkey: ENV.SMS.API_KEY, "content-type": "application/json" },
  //     body: JSON.stringify({ template_id: ENV.SMS.OTP_TEMPLATE_ID, mobile: `91${to}`, otp }),
  //   });
  //   if (!res.ok) throw new Error(`MSG91 responded ${res.status}`);
  // },
};

export const isSmsEnabled = () => Boolean(drivers[ENV.SMS.DRIVER]);

/**
 * @param {{ to: string, text: string, otp?: string }} sms
 */
export const sendSms = async (sms) => {
  const driver = drivers[ENV.SMS.DRIVER];
  if (!driver) throw new Error("SMS is not configured (SMS_DRIVER)");
  await driver(sms);
};
