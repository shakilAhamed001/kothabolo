// "npm run api:types": run this after changing the backend's requests or responses.
// It writes the API description, then the matching TypeScript types for both apps.
import path from "node:path";
import { backend, mobile, packageFile, requireVenv, root, run, venvPython, web } from "./lib.mjs";

requireVenv();
run("Describing the API", venvPython, ["-m", "app.export_openapi"], backend);
const cli = packageFile(web, "openapi-typescript", "bin", "cli.js");
for (const app of [web, mobile]) {
  const output = path.join(app, "src", "lib", "api-types.ts");
  run(`Writing ${path.relative(root, output)}`, process.execPath, [cli, path.join(root, "contracts", "openapi.json"), "-o", output], web);
}
