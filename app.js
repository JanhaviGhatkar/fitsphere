import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";

import { ENV } from "./config/constants.js";
import { swaggerSpec } from "./config/swagger.js";
import * as viewHelpers from "./utils/helpers/view.js";
import { flash } from "./middleware/flash.middleware.js";
import { attachUser, enforcePasswordChange } from "./middleware/auth.middleware.js";
import { requestLog } from "./middleware/requestLog.middleware.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";

// API routes
import authApi from "./routes/api/v1/auth.api.js";
import membersApi from "./routes/api/v1/members.api.js";
import staffApi from "./routes/api/v1/staff.api.js";
import membershipsApi from "./routes/api/v1/memberships.api.js";

// Web routes
import authRoutes from "./routes/web/auth.routes.js";
import adminRoutes from "./routes/web/admin.routes.js";
import trainerRoutes from "./routes/web/trainer.routes.js";
import clientRoutes from "./routes/web/client.routes.js";
import accountRoutes from "./routes/web/account.routes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

/* ---------- Views ---------- */
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.set("trust proxy", 1);
app.locals.appName = ENV.APP_NAME;
// initials, roleLabel, labelize, money, fmtDate, ageFrom, membershipBadge, pageUrl
Object.assign(app.locals, viewHelpers);

/* ---------- Request id + logging (first, so every line has an id) ---------- */
app.use(requestLog);

/* ---------- Security & parsing ---------- */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        "font-src": ["'self'", "https://fonts.gstatic.com", "data:"],
        "img-src": ["'self'", "data:", "blob:"],
      },
    },
  }),
);
app.use(cors());
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachUser); // req.user from Bearer token or cookie, for logs + views

/* ---------- Static files ---------- */
app.use(express.static(path.join(__dirname, "public"), { maxAge: "7d" }));

/* ---------- API ---------- */
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api/health", (req, res) =>
  res.json({ success: true, message: `${ENV.APP_NAME} API Running` }),
);
app.use("/api/v1/auth", authApi);
app.use("/api/v1/members", membersApi);
app.use("/api/v1/staff", staffApi);
app.use("/api/v1", membershipsApi);

/* ---------- Website ---------- */
app.use(viewHelpers.renderPage, flash, enforcePasswordChange);
app.use("/", authRoutes);
app.use("/account", accountRoutes);
app.use("/admin", adminRoutes);
app.use("/trainer", trainerRoutes);
app.use("/client", clientRoutes);

/* ---------- Errors ---------- */
app.use(notFound);
app.use(errorHandler);

export default app;
