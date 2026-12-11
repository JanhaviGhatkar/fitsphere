// Entry point for the TypeORM CLI (migration:generate / run / revert).
// Exports only the DataSource, which is what the CLI expects.
import { AppDataSource } from "../config/db.js";

export default AppDataSource;
