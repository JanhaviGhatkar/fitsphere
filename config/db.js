import "reflect-metadata";
import pg from "pg";
import { DataSource } from "typeorm";
import { ENV } from "./constants.js";
import { logger } from "../utils/logger/logger.js";

// Entities are listed in models/index.js (no file glob - globs silently skip
// misnamed files and break inside the webpack bundle).
import { entities } from "../models/index.js";
import { migrations } from "../database/migrations/index.js";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: ENV.DB.HOST,
  port: ENV.DB.PORT,
  username: ENV.DB.USER,
  password: ENV.DB.PASSWORD,
  database: ENV.DB.NAME,

  synchronize: ENV.DB.SYNC,
  logging: ENV.DB.LOG_QUERIES ? "all" : ["error"],

  entities,
  migrations,
  migrationsTableName: "fitsphere_migrations",
});

/**
 * Creates the database itself if it doesn't exist yet (local/dev only by default).
 * Connects to the built-in "postgres" database to run CREATE DATABASE.
 */
export const ensureDatabase = async () => {
  if (!ENV.DB.AUTO_CREATE) return;

  const name = ENV.DB.NAME;
  if (!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(name || "")) {
    throw new Error(`DB_NAME "${name}" is not a valid database name (letters, numbers, _)`);
  }

  const client = new pg.Client({
    host: ENV.DB.HOST,
    port: ENV.DB.PORT,
    user: ENV.DB.USER,
    password: ENV.DB.PASSWORD,
    database: "postgres",
  });

  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!rowCount) {
      // Name is validated above; identifiers can't be bound as $ parameters
      await client.query(`CREATE DATABASE "${name}"`);
      logger.info(`Database "${name}" created`);
    }
  } finally {
    await client.end();
  }
};

export const connectDB = async () => {
  if (typeof ENV.DB.PASSWORD !== "string") {
    throw new Error(
      `DB_PASSWORD is missing. Check .env.${ENV.APP_ENV} (run with the right APP_ENV).`,
    );
  }

  await ensureDatabase();
  await AppDataSource.initialize();
  logger.info(
    `PostgreSQL connected (${ENV.DB.NAME}, sync ${ENV.DB.SYNC ? "on" : "off"})`,
  );

  if (!ENV.DB.SYNC) {
    const pending = await AppDataSource.showMigrations();
    if (pending) {
      logger.warn("There are pending migrations. Run: npm run migration:run");
    }
  }
};
