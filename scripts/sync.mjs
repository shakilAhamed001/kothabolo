// "npm run sync": run this after changing the backend's requests or responses, or
// a file in contracts/. It gives both apps identical copies.
// It also joins the files in database/migrations into database/setup.sql.
import { copyFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { backend, mobile, packageFile, requireVenv, root, run, setupSql, setupSqlFile, sharedFiles, venvPython, web } from "./lib.mjs";

requireVenv();
writeFileSync(setupSqlFile, setupSql());
run("Describing the API", venvPython, ["-m", "app.export_openapi"], backend);
const cli = packageFile(web, "openapi-typescript", "bin", "cli.js");
for (const app of [web, mobile]) {
  const lib = path.join(app, "src", "lib");
  const types = path.join(lib, "api-types.ts");
  run(`Updating ${path.relative(root, lib)}`, process.execPath, [cli, path.join(root, "contracts", "openapi.json"), "-o", types], web);
  for (const file of sharedFiles) copyFileSync(path.join(root, "contracts", file), path.join(lib, file));
}
