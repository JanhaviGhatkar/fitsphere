import express from "express";

import cors from "cors";

import helmet from "helmet";

import morgan from "morgan";

import compression from "compression";

import cookieParser from "cookie-parser";

import { ENV } from "./config/constants.js";

import { logger } from "./utils/logger/logger.js";

import { errorHandler } from "./middleware/error.middleware.js";

const app = express();

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true,
  }),
);

app.use(cors());

app.use(helmet());

app.use(compression());

app.use(cookieParser());

app.use(
  morgan("dev", {
    stream: {
      write: (message) => {
        logger.info(message.trim());
      },
    },
  }),
);

app.get("/", (req, res) => {
  return res.json({
    success: true,

    message: `${ENV.APP_NAME} API Running`,
  });
});

app.use(errorHandler);

export default app;
