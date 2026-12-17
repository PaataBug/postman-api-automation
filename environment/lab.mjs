import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
const base = "http://127.0.0.1:43872";
const file = ".lab/users.json";
function compose(...args) {
  const r = spawnSync("docker", ["compose", ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (r.status !== 0)
    throw Error(
      "Compose " + args[0] + " failed. Check Docker and the lab port.",
    );
  return r.stdout;
}
async function up() {
  if (existsSync(file) || compose("ps", "-aq").trim())
    throw Error("Lab exists. Use npm run down before a fresh start.");
  compose("up", "-d");
  for (let i = 0; i < 90; i++) {
    const r = await fetch(base + "/api/v1/version", {
      signal: AbortSignal.timeout(1500),
    }).catch(() => null);
    if (r?.ok && (await r.json()).version === "28.4.0") break;
    if (i === 89) throw Error("Gitea 28.4.0 not ready");
    await delay(1000);
  }
  mkdirSync(".lab", { recursive: true, mode: 0o700 });
  const users = {};
  for (const name of ["owner0", "reader0", "writer0"]) {
    const password = randomBytes(20).toString("hex") + "Az!";
    const r = spawnSync(
      "docker",
      [
        "compose",
        "exec",
        "-T",
        "forge",
        "sh",
        "-c",
        'read -r pass; exec gitea admin user create --username "$1" --email "$1@example.invalid" --password "$pass" --must-change-password=false',
        "lab",
        name,
      ],
      { input: password + "\n", encoding: "utf8" },
    );
    if (r.status !== 0) throw Error("Cannot create " + name);
    const response = await fetch(base + "/api/v1/users/" + name + "/tokens", {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization:
          "Basic " + Buffer.from(name + ":" + password).toString("base64"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "lab",
        scopes: [
          "write:repository",
          "write:issue",
          name.startsWith("owner") ? "write:user" : "read:user",
        ],
      }),
    });
    if (response.status !== 201) throw Error("Token setup " + response.status);
    const { sha1: token } = await response.json();
    if (!token) throw Error("Missing token");
    users[name] = { name, password, token };
  }
  writeFileSync(file, JSON.stringify(users), { mode: 0o600 });
  console.log("Gitea 28.4.0 ready at " + base);
}
if (process.argv[2] === "down") {
  compose("down", "-v");
  rmSync(".lab", { recursive: true, force: true });
} else if (process.argv[2] === "up") await up();
else throw Error("Expected up or down");
