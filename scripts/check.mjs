// "npm run check": runs every automatic check. Run it before saving work to Git.
import { readFileSync } from "node:fs";
import path from "node:path";
import { backend, fail, mobile, npm, requireVenv, root, run, setupSql, setupSqlFile, sharedFiles, venvPython, web } from "./lib.mjs";

requireVenv();
for (const app of [web, mobile]) {
  for (const file of sharedFiles) {
    const original = readFileSync(path.join(root, "contracts", file), "utf8");
    if (readFileSync(path.join(app, "src", "lib", file), "utf8") !== original) {
      fail(`${file} is different in ${path.relative(root, app)}. Edit it in contracts/, then run "npm run sync".`);
    }
  }
}
if (readFileSync(setupSqlFile, "utf8") !== setupSql()) fail('database/setup.sql is out of date. Run "npm run sync".');
run("Start file: tests", process.execPath, ["--test", ...["keys", "gemini-key", "phone"].map((name) => path.join(root, "scripts", `${name}.test.mjs`))], root);
run("Backend: code style", venvPython, ["-m", "ruff", "check", "."], backend);
run("Backend: tests", venvPython, ["-m", "pytest", "-q"], backend);
npm("Website: code style", ["run", "lint"], web);
npm("Website: tests", ["run", "test"], web);
npm("Website: full build", ["run", "build"], web);
npm("Android app: code style", ["run", "lint"], mobile);
npm("Android app: types", ["run", "typecheck"], mobile);
console.log("\n✓ Every check passed.\n");
