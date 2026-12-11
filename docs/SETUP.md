# FitSphere — setup and conventions

## 1. Run it locally

```bash
npm install
cp .env.example .env.local        # fill in DB_PASSWORD, JWT_SECRET, SEED_ADMIN_*
npm run seed:local                # creates the database, tables, roles, first Super Admin
npm run local
```

- Website: http://localhost:5000 → `/login`
- API docs: http://localhost:5000/api-docs
- Health: http://localhost:5000/api/health

With `MAIL_DRIVER=log` (the local default) no email is sent: OTP codes are printed in the terminal.

## 2. Folder conventions

```
routes/api/v1/<module>.api.js        JSON API      -> /api/v1/<module>/...
routes/web/<area>.routes.js          Website pages -> /login, /admin/..., /trainer/..., /client/...

controllers/api/v1/<module>.controller.js     returns JSON only (successResponse / next(error))
controllers/web/<area>/<page>.controller.js   renders views / redirects only

services/<module>/*.service.js       ALL business logic + DB access. Shared by API and web.
validators/<module>/*.validator.js   Joi schemas, shared by API and web
models/*.model.js                    TypeORM entities -> register in models/index.js
```

Rules:
- A controller never touches the database directly — it calls a service.
- API controllers never render; web controllers never send JSON.
- API validation: `validate(schema)` middleware (400 JSON).
  Web validation: `validateBody(schema, req.body)` in the controller, then re-render the form.
- Only `config/constants.js` reads `process.env`. Everything else imports `ENV`.

## 3. Views (no duplicated markup)

```
views/partials/shell.ejs    head + sidebar + navbar + footer (the app frame, written once)
views/layouts/admin.ejs     only the admin menu items -> includes shell
views/admin/dashboard.ejs   only the page content
```

Controller: `res.page("admin/dashboard", { title, ...data }, "admin")`.
Login and error pages are standalone but share `partials/head`.

## 4. Login (two ways)

| | Web | API |
|---|---|---|
| Password | `POST /login` | `POST /api/v1/auth/login` `{ identifier, password }` |
| OTP step 1 | `POST /login/otp/send` | `POST /api/v1/auth/otp/send` `{ identifier }` |
| OTP step 2 | `POST /login/otp/verify` | `POST /api/v1/auth/otp/verify` `{ identifier, code }` |

`identifier` = email or 10-digit mobile. Both methods end in `createSession()` (same checks, same JWT).
Web stores the JWT in an httpOnly cookie; API clients send `Authorization: Bearer <token>`.

OTP rules (all in `.env`): 6 digits, 5 min expiry, single use, 5 wrong tries, 60 s between sends,
5 per hour. Only an HMAC of the code is stored (`fitsphere_otps`).
Delivery: mobile number + SMS configured → SMS, otherwise email.
To enable SMS, add the provider in `services/notifications/sms.service.js` and set `SMS_DRIVER`.

## 5. Logging

| | local | development | production |
|---|---|---|---|
| Level | debug | info | **warn** |
| Console | yes | yes | no |
| Files | no | yes | yes (JSON) |
| Kept | — | 7 days | 30 days, gzipped |

Files: `logs/app/app-YYYY-MM-DD.log` and `logs/error/error-YYYY-MM-DD.log`, rotated daily (20 MB max each).

- Every request gets an id (`X-Request-Id` header, shown on error pages as "Reference").
  Search the logs for it to see everything that happened in that request.
- One line per request: 5xx = error, 4xx = warn, others = http.
  So production only records failed requests, errors, security events and the startup line.
- Inside a controller use `req.log.info(...)` (tagged with the request id), elsewhere `logger`.
- Passwords, OTPs, tokens, cookies and secrets are masked as `***` automatically.
- Override anything with `LOG_LEVEL`, `LOG_CONSOLE`, `LOG_FILE`, `LOG_RETENTION_DAYS`.

## 6. Database

- **Database**: created automatically when `DB_AUTO_CREATE=true` (local/dev default).
- **Tables**: created/updated from models when `DB_SYNC=true` (local/dev default).
- **Production**: `DB_SYNC=false`. Schema changes go through migrations:

```bash
npm run migration:generate -- CreateMembershipPlans   # diff models vs your local DB
# add the new class to database/migrations/index.js, commit it
npm run migration:run:prod                            # on the server
npm run migration:show                                # what's applied / pending
npm run migration:revert                              # undo the last one
```

The server logs a warning on startup if migrations are pending.

## 7. Roles

| Role | Lands on | Can create |
|---|---|---|
| SUPER_ADMIN | /admin/dashboard | everyone, including admins |
| ADMIN | /admin/dashboard | staff (not admins) and members |
| MANAGER, RECEPTIONIST | /admin/dashboard | members |
| TRAINER | /trainer/dashboard | — |
| MEMBER | /client/dashboard | — |

## 8. Accounts, onboarding and plans

### Who can do what

| Action | Super Admin | Admin | Manager | Receptionist | Trainer | Member |
|---|---|---|---|---|---|---|
| Onboard / edit / renew members | ✓ | ✓ | ✓ | ✓ | | |
| Create staff | any role | Manager, Trainer, Receptionist | | | | |
| Create / price plans & training types | ✓ | ✓ | view | view | | |

Rules enforced in the services (not just hidden in the UI): nobody changes their own role or
deactivates themselves; only a Super Admin creates or edits Admins.

### New account flow (staff and members)

1. Staff fills the form → account + profile saved in **one transaction**.
2. A **temporary password** (10 chars, no look-alike characters) is emailed with the login link.
   If the email fails, the screen shows the temporary password once so it can be handed over.
3. First sign-in → the user is held on **/account/password** until they set their own.
   API clients get `403 Password change required` until they call `POST /api/v1/auth/change-password`.
4. Members can always use **one-time code** login instead of a password.
5. "Reset password" on any profile repeats steps 2–3.

### Member onboarding (Admin → Members → Onboard member)

| Step | Saves to |
|---|---|
| 1 Personal (name, mobile, email, gender, DOB) | `fitsphere_users` (login) + `fitsphere_members` |
| 2 Address & emergency contact | `fitsphere_members` |
| 3 Health & fitness + starting measurements + health declaration | `fitsphere_members`, first row in `fitsphere_member_progress` |
| 4 Plan + training type + trainer + start date + discount | `fitsphere_subscriptions` |
| 5 Review → Create | everything above, then the welcome email |

Pricing: `total = plan price + (training monthly fee × months in plan) − discount`.
Prices are **copied into the subscription**, so changing a plan's price later never changes what a member paid.

Membership status is worked out from the dates (no cron needed):
active (today within dates) · expiring soon (≤ 7 days left) · upcoming · expired · cancelled.
Renewals start the day after the current membership ends, so no days are lost.

### Facilities (Admin → Facilities)

Everything the gym / sports complex offers, described once:
- **Category**: Fitness, Wellness & spa, Pool & aquatics, Sports courts & turfs, Mind & body, Amenities.
- **Charged as**: *Included with membership* or *Booked by the hour* (with ₹ per hour, e.g. badminton court ₹400, cricket turf ₹1,200).
- **Details**: free "Label: value" lines, e.g. `Size: 25 m x 12 m`, `Depth: 3.5 - 6 ft`; plus capacity and timings.
- Hidden facilities can't be added to new plans; plans that already include them keep them.

Hourly prices are stored now and will be used by the court / turf booking module later.

### Plans and training types

- **Facilities included**: tick facilities on the plan form; each has its own access note
  (e.g. Sauna → "2 sessions a week", Badminton → "4 free hours / month, then hourly rate").
- **Extra benefits**: free text, one per line (e.g. "3 free nutrition guidance sessions").

- Plans: name, duration (monthly 30 / quarterly 90 / half-yearly 180 / annual 365 / custom days),
  price, access level, features. Plans are **hidden, never deleted** (old memberships point at them).
- Training types (seeded): Self Training, General Assistance, Personal Training (trainer required),
  Group Training. Admins can rename them and set the monthly fee; the trainer rule is fixed per type.
- `npm run seed:local` adds the 4 training types, 11 sample facilities (only if none exist) and 4 sample plans
  linked to those facilities (only if no plans exist).
