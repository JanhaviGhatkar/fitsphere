import app from "./app.js";

import { ENV } from "./config/constants.js";
import { connectDB } from "./config/db.js";

import { logger } from "./utils/logger/logger.js";

const startServer = async () => {
  try {
    await connectDB();
    app.listen(ENV.PORT, () => {
      logger.info(`${ENV.APP_NAME} running on PORT ${ENV.PORT}`);
    });
  } catch (error) {
    logger.error(`Server Error: ${error.message}`);
  }
};
startServer();
