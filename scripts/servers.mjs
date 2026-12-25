// Starts the backend together with the website or the Android app, and stops them together.
import { spawn } from "node:child_process";
import net from "node:net";
import { backend, fail, mobile, packageFile, requireVenv, venvPython, web } from "./lib.mjs";

function portIsFree(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port, host);
  });
}

/** "target" is "web" or "mobile". Returns once both programs have been started. */
export async function startKothaBolo(target, { forPhone = target === "mobile" } = {}) {
  requireVenv();
  const app =
    target === "mobile"
      ? { name: "Android app", port: 8081, cwd: mobile, args: [packageFile(mobile, "expo", "bin", "cli"), "start"] }
      : { name: "Website", port: 3000, cwd: web, args: [packageFile(web, "next", "dist", "bin", "next"), "dev", "--port", "3000"] };

  // A phone reaches the backend over Wi-Fi, so only then is it open to the network.
  const host = forPhone ? "0.0.0.0" : "127.0.0.1";

  for (const [name, port] of [["Backend", 8000], [app.name, app.port]]) {
    if (!(await portIsFree(port, host))) {
      fail(`${name} cannot start because port ${port} is in use. KothaBolo is probably running in another window. Close that window, then try again.`);
    }
  }

  console.log("\nStarting KothaBolo. Press Ctrl+C to stop.");
  console.log("  Backend:  http://localhost:8000/docs");
  if (target !== "mobile") console.log("  Website:  http://localhost:3000");
  console.log("");

  const children = [];
  let stopping = false;

  function stop(code) {
    if (stopping) return;
    stopping = true;
    process.exitCode = code;
    for (const child of children) if (child.exitCode === null) child.kill();
  }

  function start(name, command, args, cwd) {
    const child = spawn(command, args, { cwd, stdio: "inherit" });
    children.push(child);
    child.on("exit", (code) => {
      if (stopping) return;
      console.error(`\n${name} stopped${code ? " because of an error. Read the messages above" : ""}.`);
      stop(code ?? 1);
    });
  }

  process.on("SIGINT", () => stop(0));
  process.on("SIGTERM", () => stop(0));

  start("Backend", venvPython, ["-m", "uvicorn", "app.main:app", "--reload", "--reload-dir", "app", "--host", host, "--port", "8000", "--no-access-log"], backend);
  start(app.name, process.execPath, app.args, app.cwd);
  return { running: () => !stopping };
}
