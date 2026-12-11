/**
 * Set a new password for a user from the terminal.
 *
 *   npm run reset-password -- ceo@fitsphere.com NewPass@123          (uses .env.local)
 *   npm run reset-password:dev -- ceo@fitsphere.com NewPass@123      (uses .env.development)
 *
 * The email can also be a 10-digit mobile number.
 * Also reports whether the user can actually log in (profile + role present).
 */
import { AppDataSource } from "../../config/db.js";
import { ENV, USER_TYPE } from "../../config/constants.js";
import { hashPassword } from "../../config/jwt.js";
import { findLoginUser } from "../../services/auth/auth.service.js";

const [identifier, password] = process.argv.slice(2);

if (!identifier || !password) {
  console.error("Usage: npm run reset-password -- <email or mobile> <new password>");
  process.exit(1);
}
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  console.error("Password must be at least 8 characters with letters and numbers.");
  process.exit(1);
}

const run = async () => {
  await AppDataSource.initialize();
  try {
    console.log(`[reset-password] database: ${ENV.DB.NAME} (.env.${ENV.APP_ENV})`);

    const user = await findLoginUser(identifier);
    if (!user) {
      console.error(`No active user found for "${identifier}".`);
      process.exitCode = 1;
      return;
    }

    await AppDataSource.getRepository("User").update(user.id, {
      password: await hashPassword(password),
    });
    console.log(`Password updated for ${user.email} (user id ${user.id}).`);

    // Can this account actually log in?
    const isStaff = user.userType === USER_TYPE.MANAGEMENT;
    const profile = isStaff ? user.management : user.member;
    if (!profile) {
      console.warn(
        `WARNING: no ${isStaff ? "staff (managements)" : "member (members)"} profile for this user - login will fail with "profile incomplete".`,
      );
    } else if (isStaff && !profile.role) {
      console.warn("WARNING: staff profile has no role - login will fail. Assign a role_id in fitsphere_managements.");
    } else {
      const role = isStaff ? profile.role.name : "MEMBER";
      console.log(`Login ready: ${profile.firstName || ""} ${profile.lastName || ""} - role ${role}`.replace(/\s+/g, " "));
    }
  } finally {
    await AppDataSource.destroy();
  }
};

run().catch((err) => {
  console.error(`[reset-password] failed: ${err.message}`);
  process.exit(1);
});
