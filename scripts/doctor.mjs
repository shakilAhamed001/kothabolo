// "npm run doctor": checks that this computer has the tools KothaBolo needs. Changes nothing.
import { findPython, nodeIsSupported, versionOf } from "./lib.mjs";

const node = process.versions.node;
const python = findPython();
const git = versionOf("git");

const checks = [
  {
    ok: nodeIsSupported(node),
    good: `Node.js ${node}`,
    bad: `Node.js ${node} is not supported. Install the LTS version from https://nodejs.org`,
  },
  {
    ok: Boolean(python.version),
    good: `Python ${python.version}`,
    bad: python.tooOld
      ? `Python ${python.tooOld} is too old. Install 3.11 or newer from https://www.python.org/downloads/`
      : 'Python was not found. Install it from https://www.python.org/downloads/ and tick "Add python.exe to PATH"',
  },
  {
    ok: Boolean(git),
    optional: true,
    good: `Git ${git}`,
    bad: "Git was not found. KothaBolo runs without it. You need it later to back up your code: https://git-scm.com/downloads",
  },
];

console.log("\nKothaBolo computer check\n");
for (const { ok, optional, good, bad } of checks) {
  console.log(ok ? `  ✓ ${good}` : `  ${optional ? "–" : "✗"} ${bad}`);
}

if (checks.every(({ ok, optional }) => ok || optional)) {
  console.log('\nEverything is ready. Next, run "npm run setup".\n');
} else {
  console.log("\nInstall what is missing, close and reopen the terminal, then run this again.\n");
  process.exit(1);
}
