import "reflect-metadata";
import { DataSource } from "typeorm";
// import pkg from "pg";
import { ENV } from "./constants.js";
import { logger } from "../utils/logger/logger.js";

// const { Pool } = pkg;
export const AppDataSource = new DataSource({
  type: "postgres",
  host: ENV.DB.HOST,
  port: ENV.DB.PORT,
  username: ENV.DB.USER,
  password: ENV.DB.PASSWORD,
  database: ENV.DB.NAME,

  synchronize: true,

  logging: false,

  entities: ["models/*.model.js"],

  migrations: ["database/migrations/*.js"],
});

export const connectDB = async () => {
  try {
    await AppDataSource.initialize();

    logger.info("PostgreSQL connected successfully");
  } catch (error) {
    logger.error(`PostgreSQL Connection Error: ${error.message}`);

    process.exit(1);
  }
};

// export const executeQuery = async ({
//   query,
//   values = [],
//   readOnly = false,
// }) => {
//   try {
//     const start = Date.now();

//     const result = await pool.query(query, values);

//     const duration = Date.now() - start;

//     logger.info(`
// DB QUERY EXECUTED
// Duration: ${duration}ms
// ReadOnly: ${readOnly}
// Query: ${query}
//     `);

//     return result;
//   } catch (error) {
//     logger.error(`
// DB QUERY FAILED
// Query: ${query}
// Error: ${error.message}
//     `);

//     throw error;
//   }
// };
