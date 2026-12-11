/**
 * @swagger
 * tags:
 *   - name: Members
 *     description: Member onboarding and management (Super Admin, Admin, Manager, Receptionist)
 *   - name: Staff
 *     description: Staff and trainer accounts (Super Admin, Admin)
 *   - name: Memberships
 *     description: Membership plans and training types
 */

/**
 * @swagger
 * /api/v1/members:
 *   get:
 *     summary: List members
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, schema: { type: string }, description: "Name, phone, email or member ID" }
 *       - { in: query, name: status, schema: { type: string, enum: [active, expiring, expired, none, inactive] } }
 *       - { in: query, name: planId, schema: { type: integer } }
 *       - { in: query, name: trainerId, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20 } }
 *     responses:
 *       200: { description: "{ items, total, page, limit, pages } - each item has `membership`" }
 *   post:
 *     summary: Onboard a member (account + profile + measurements + first membership)
 *     description: |
 *       Everything is saved in one transaction. A temporary password is emailed;
 *       if the email fails, `welcome.tempPassword` is returned so staff can hand it over.
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example:
 *             firstName: Priya
 *             lastName: Subramanian
 *             phone: "9123456780"
 *             email: priya@example.com
 *             gender: female
 *             dob: "1996-04-12"
 *             city: Chennai
 *             emergencyContactName: Ravi (father)
 *             emergencyContactPhone: "9876500000"
 *             fitnessGoal: Weight loss
 *             fitnessLevel: beginner
 *             activityLevel: light
 *             medicalConditions: Mild asthma (inhaler)
 *             heightCm: 162
 *             weightKg: 68.4
 *             healthDeclaration: true
 *             planId: 2
 *             trainingTypeId: 3
 *             trainerId: 4
 *             startDate: "2026-12-15"
 *             discount: 500
 *             paymentReceived: true
 *     responses:
 *       201: { description: "{ member, subscription, welcome: { sent, tempPassword? } }" }
 *       400: { description: Validation failed / plan or trainer not valid }
 *       409: { description: Email or mobile already registered }
 */

/**
 * @swagger
 * /api/v1/members/{id}:
 *   get:
 *     summary: Member profile with current membership, history and latest measurements
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: "{ member, current, subscriptions, progress }" }, 404: { description: Not found } }
 *   put:
 *     summary: Update profile (same fields as onboarding steps 1-3, without measurements)
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: Updated } }
 *
 * /api/v1/members/{id}/status:
 *   patch:
 *     summary: Activate / deactivate (deactivated members can't sign in)
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody: { content: { application/json: { example: { isActive: false } } } }
 *     responses: { 200: { description: Done } }
 *
 * /api/v1/members/{id}/renew:
 *   post:
 *     summary: Renew or change plan
 *     description: Starts the day after the current membership ends unless `startDate` is given.
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody: { content: { application/json: { example: { planId: 3, trainingTypeId: 1, paymentReceived: true } } } }
 *     responses: { 201: { description: New subscription } }
 *
 * /api/v1/members/{id}/trainer:
 *   patch:
 *     summary: Assign / change / remove the trainer on the current membership
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody: { content: { application/json: { example: { trainerId: 4 } } } }
 *     responses: { 200: { description: Done } }
 *
 * /api/v1/members/{id}/reset-password:
 *   post:
 *     summary: Email a new temporary password
 *     tags: [Members]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: "{ sent, tempPassword? }" } }
 */

/**
 * @swagger
 * /api/v1/staff:
 *   get:
 *     summary: List staff
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, schema: { type: string } }
 *       - { in: query, name: role, schema: { type: string, enum: [SUPER_ADMIN, ADMIN, MANAGER, TRAINER, RECEPTIONIST] } }
 *       - { in: query, name: status, schema: { type: string, enum: [active, inactive] } }
 *     responses: { 200: { description: Paged list } }
 *   post:
 *     summary: Create a staff account (temporary password emailed)
 *     description: Admins can create Manager / Trainer / Receptionist. Only a Super Admin can create Admins.
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example:
 *             role: TRAINER
 *             firstName: Arjun
 *             lastName: Kumar
 *             phone: "9876543210"
 *             email: arjun@fitsphere.in
 *             joiningDate: "2026-12-10"
 *             salaryAmount: 25000
 *             salaryType: monthly
 *             specialization: Strength & conditioning
 *             experienceYears: 5
 *             certifications: ACE CPT
 *     responses:
 *       201: { description: "{ staff, welcome: { sent, tempPassword? } }" }
 *       403: { description: Not allowed to create this role }
 *       409: { description: Email or mobile already registered }
 *
 * /api/v1/staff/trainers:
 *   get:
 *     summary: Active trainers (for onboarding dropdowns)
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: List } }
 *
 * /api/v1/staff/roles:
 *   get:
 *     summary: Roles the caller may assign
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: List } }
 *
 * /api/v1/staff/{id}:
 *   get:
 *     summary: Staff profile
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: Profile } }
 *   put:
 *     summary: Update staff (nobody can change their own role)
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: Updated } }
 *
 * /api/v1/staff/{id}/status:
 *   patch:
 *     summary: Activate / deactivate (you can't deactivate yourself)
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody: { content: { application/json: { example: { isActive: false } } } }
 *     responses: { 200: { description: Done } }
 *
 * /api/v1/staff/{id}/reset-password:
 *   post:
 *     summary: Email a new temporary password
 *     tags: [Staff]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: "{ sent, tempPassword? }" } }
 */

/**
 * @swagger
 * /api/v1/plans:
 *   get:
 *     summary: Membership plans (?active=1 for on-sale only)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: List } }
 *   post:
 *     summary: Create plan (Super Admin / Admin)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           example:
 *             name: Gym + Wellness - Quarterly
 *             planType: quarterly
 *             price: 6500
 *             accessLevel: standard
 *             facilities:
 *               - { facilityId: 1 }
 *               - { facilityId: 3, accessNote: "Weekdays only" }
 *               - { facilityId: 7, accessNote: "4 free hours / month, then hourly rate" }
 *             features: ["3 free nutrition guidance sessions", "Monthly body composition check"]
 *     responses: { 201: { description: Created } }
 *
 * /api/v1/plans/{id}:
 *   get:
 *     summary: One plan (with `facilities` - each has `accessNote`)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: Plan } }
 *   put:
 *     summary: Update plan (new price applies to new sales only)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: Updated } }
 *
 * /api/v1/plans/{id}/status:
 *   patch:
 *     summary: Put on sale / hide
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody: { content: { application/json: { example: { isActive: false } } } }
 *     responses: { 200: { description: Done } }
 *
 * /api/v1/plans/{id}/quote:
 *   get:
 *     summary: Price for a plan + training type (+ discount)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: query, name: trainingTypeId, required: true, schema: { type: integer } }
 *       - { in: query, name: discount, schema: { type: number } }
 *     responses: { 200: { description: "{ months, planPrice, trainingFee, discount, totalAmount }" } }
 *
 * /api/v1/training-types:
 *   get:
 *     summary: Training types (Self / General / Personal / Group)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: List } }
 *
 * /api/v1/training-types/{id}:
 *   put:
 *     summary: Rename / reprice a training type (Super Admin / Admin)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody: { content: { application/json: { example: { name: Personal Training, monthlyFee: 5000, isActive: true } } } }
 *     responses: { 200: { description: Updated } }
 */

/**
 * @swagger
 * /api/v1/facilities:
 *   get:
 *     summary: Facilities (?active=1, ?grouped=1 to group by category)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     responses: { 200: { description: List } }
 *   post:
 *     summary: Add a facility (Super Admin / Admin)
 *     description: |
 *       category: fitness | wellness | aquatic | sports | mind_body | amenity.
 *       pricingType: included (part of membership) or hourly (needs hourlyRate).
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       content:
 *         application/json:
 *           examples:
 *             pool:
 *               summary: Swimming pool
 *               value:
 *                 name: Swimming pool
 *                 category: aquatic
 *                 pricingType: included
 *                 capacity: 30
 *                 timings: "6 AM - 9 PM, closed Monday 2-4 PM"
 *                 specs: [{ label: Size, value: "25 m x 12 m" }, { label: Depth, value: "3.5 - 6 ft" }]
 *             court:
 *               summary: Badminton court (hourly)
 *               value: { name: Badminton court 1, category: sports, pricingType: hourly, hourlyRate: 400, capacity: 4 }
 *     responses: { 201: { description: Created }, 409: { description: Name already used } }
 *
 * /api/v1/facilities/{id}:
 *   get:
 *     summary: One facility
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: Facility } }
 *   put:
 *     summary: Update a facility
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     responses: { 200: { description: Updated } }
 *
 * /api/v1/facilities/{id}/status:
 *   patch:
 *     summary: Show / hide (hidden can't be added to new plans; existing plans keep it)
 *     tags: [Memberships]
 *     security: [{ bearerAuth: [] }]
 *     parameters: [{ in: path, name: id, required: true, schema: { type: integer } }]
 *     requestBody: { content: { application/json: { example: { isActive: false } } } }
 *     responses: { 200: { description: Done } }
 */
