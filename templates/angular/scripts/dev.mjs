// Starts the chat API on a free local port and `ng serve` on PORT (default 4200), which proxies
// /api to the API (proxy.conf.mjs).
import { spawn } from "node:child_process";
import { createServer } from "node:net";

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

const apiPort = process.env.API_PORT || String(await freePort());
const env = { ...process.env, API_PORT: apiPort, NG_CLI_ANALYTICS: "false" };
const children = [
  spawn(
    process.execPath,
    ["--watch-path=server", "--watch-path=src/app/openui", "server/index.mjs"],
    {
      stdio: "inherit",
      env,
    },
  ),
  spawn(
    process.execPath,
    ["node_modules/@angular/cli/bin/ng.js", "serve", "--port", process.env.PORT || "4200"],
    { stdio: "inherit", env },
  ),
];

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill("SIGTERM");
  process.exitCode = code;
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
for (const child of children) {
  child.on("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  child.on("exit", (code) => stop(code ?? 0));
}
