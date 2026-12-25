// "npm run check": runs every automatic check. Run it before saving work to Git.
import { backend, mobile, npm, requireVenv, run, venvPython, web } from "./lib.mjs";

requireVenv();
run("Backend: code style", venvPython, ["-m", "ruff", "check", "."], backend);
run("Backend: tests", venvPython, ["-m", "pytest", "-q"], backend);
npm("Website: code style", ["run", "lint"], web);
npm("Website: tests", ["run", "test"], web);
npm("Website: full build", ["run", "build"], web);
npm("Android app: code style", ["run", "lint"], mobile);
npm("Android app: types", ["run", "typecheck"], mobile);
console.log("\n✓ Every check passed.\n");
