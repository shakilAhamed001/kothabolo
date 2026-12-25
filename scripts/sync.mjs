// "npm run sync": run this after changing the backend's requests or responses, or
// a file in contracts/. It gives both apps identical copies.
import { copyFileSync } from "node:fs";
import path from "node:path";
import { backend, mobile, packageFile, requireVenv, root, run, sharedFiles, venvPython, web } from "./lib.mjs";

requireVenv();
run("Describing the API", venvPython, ["-m", "app.export_openapi"], backend);
const cli = packageFile(web, "openapi-typescript", "bin", "cli.js");
for (const app of [web, mobile]) {
  const lib = path.join(app, "src", "lib");
  const types = path.join(lib, "api-types.ts");
  run(`Updating ${path.relative(root, lib)}`, process.execPath, [cli, path.join(root, "contracts", "openapi.json"), "-o", types], web);
  for (const file of sharedFiles) copyFileSync(path.join(root, "contracts", file), path.join(lib, file));
}
