/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Login and account creation
 */

/**
 * @swagger
 * /api/v1/auth/login:
 *   post:
 *     summary: Log in with password (any role)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [identifier, password]
 *             properties:
 *               identifier: { type: string, description: "Email or 10-digit mobile", example: admin@fitsphere.in }
 *               password: { type: string, example: Admin@12345 }
 *     responses:
 *       200:
 *         description: Returns a JWT, the user and the dashboard path for their role
 *       401:
 *         description: Invalid email/phone or password
 *       403:
 *         description: Account deactivated, profile missing or no role assigned
 *       429:
 *         description: Too many attempts
 */

/**
 * @swagger
 * /api/v1/auth/otp/send:
 *   post:
 *     summary: Send a one-time login code
 *     description: |
 *       Mobile number + SMS configured -> SMS. Otherwise the code goes to the account's email.
 *       Unknown accounts get the same generic reply, so accounts can't be discovered.
 *       With MAIL_DRIVER=log (local) the code is printed in the server terminal.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [identifier]
 *             properties:
 *               identifier: { type: string, example: admin@fitsphere.in }
 *     responses:
 *       200:
 *         description: "{ sentTo (masked), channel, expiresInSec, resendInSec }"
 *       429:
 *         description: Resend too soon, or hourly limit reached
 *       503:
 *         description: Email/SMS could not be delivered
 */

/**
 * @swagger
 * /api/v1/auth/otp/verify:
 *   post:
 *     summary: Verify the code and log in
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [identifier, code]
 *             properties:
 *               identifier: { type: string, example: admin@fitsphere.in }
 *               code: { type: string, example: "482913" }
 *     responses:
 *       200:
 *         description: Same response as password login
 *       401:
 *         description: Wrong or expired code (message says how many attempts are left)
 *       429:
 *         description: Too many wrong attempts - request a new code
 */

/**
 * @swagger
 * /api/v1/auth/change-password:
 *   post:
 *     summary: Change own password (required after a temporary password)
 *     description: |
 *       Accounts created by the gym get a temporary password. Until it is changed,
 *       every other API call answers 403 "Password change required".
 *       Returns a fresh token - use it from now on.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword, confirmPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string, example: MyNewPass123 }
 *               confirmPassword: { type: string, example: MyNewPass123 }
 *     responses:
 *       200: { description: New session (same shape as login) }
 *       400: { description: Wrong current password / rules not met }
 */

/**
 * @swagger
 * /api/v1/auth/profile:
 *   get:
 *     summary: Current user from the token
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Token payload (id, profileId, email, userType, role, name)
 */
