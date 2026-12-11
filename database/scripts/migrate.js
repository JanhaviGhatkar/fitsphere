/**
 * Cross-platform wrapper around the TypeORM CLI (works on Windows PowerShell too).
 *
 *   npm run migration:generate -- CreateMembershipPlans   (compares models to the DB)
 *   npm run migration:create   -- AddIndexes              (empty migration to write by hand)
 *   npm run migration:run                                 (apply pending)
 *   npm run migration:revert                              (undo the last one)
 *   npm run migration:show                                (list applied / pending)
 *
 * Uses .env.<APP_ENV>; defaults to .env.local. Production: npm run migration:run:prod
 * After generate/create, add the new class to database/migrations/index.js.
 */
import { spawnSync } from "child_process";

const [action, name] = process.argv.slice(2);
const DS = "database/data-source.js";
const DIR = "database/migrations";

const commands = {
  generate: () => ["migration:generate", `${DIR}/${requireName()}`, "-d", DS, "--outputJs", "--esm"],
  create: () => ["migration:create", `${DIR}/${requireName()}`, "--outputJs", "--esm"],
  run: () => ["migration:run", "-d", DS],
  revert: () => ["migration:revert", "-d", DS],
  show: () => ["migration:show", "-d", DS],
};

function requireName() {
  if (!name || !/^[A-Za-z][A-Za-z0-9]+$/.test(name)) {
    console.error("Give the migration a PascalCase name, e.g. npm run migration:generate -- CreateMembershipPlans");
    process.exit(1);
  }
  return name;
}

if (!commands[action]) {
  console.error(`Unknown action "${action}". Use one of: ${Object.keys(commands).join(", ")}`);
  process.exit(1);
}

const result = spawnSync("npx", ["typeorm", ...commands[action]()], {
  stdio: "inherit",
  env: { ...process.env, APP_ENV: process.env.APP_ENV || "local" },
  shell: process.platform === "win32",
});

if (["generate", "create"].includes(action) && result.status === 0) {
  console.log(`\nNext: import the new file in ${DIR}/index.js and add it to the migrations array.`);
}
process.exit(result.status ?? 1);
