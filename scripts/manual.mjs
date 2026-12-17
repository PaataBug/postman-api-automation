import { readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
const path = ".lab/manual.local.json";
const environment = JSON.parse(
  readFileSync("environments/local.template.json", "utf8"),
);
const users = JSON.parse(readFileSync(".lab/users.json", "utf8"));
const base = "http://127.0.0.1:43872/api/v1";
const request = async (method, url, status, data) => {
  const response = await fetch(base + url, {
    method,
    redirect: "error",
    headers: {
      Authorization: "token " + users.owner0.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (response.status !== status)
    throw Error(
      "Manual setup expected " + status + " received " + response.status,
    );
};
if (process.argv[2] === "clean") {
  const name = JSON.parse(readFileSync(path, "utf8")).values.find(
    (v) => v.key === "repo",
  ).value;
  if (!/^triage-[a-f0-9]{12}$/.test(name)) throw Error("Invalid repository");
  await request("DELETE", "/repos/owner0/" + name, 204);
  rmSync(path);
} else {
  if (existsSync(path)) throw Error("Clean the previous manual run first");
  const repo = "triage-" + randomUUID().replaceAll("-", "").slice(0, 12);
  const values = {
    repo,
    ownerToken: users.owner0.token,
    readerToken: users.reader0.token,
    outsiderToken: users.writer0.token,
  };
  await request("POST", "/user/repos", 201, {
    name: repo,
    private: true,
    auto_init: true,
  });
  for (const v of environment.values) v.value = values[v.key] ?? v.value;
  writeFileSync(path, JSON.stringify(environment), { mode: 0o600 });
  await request(
    "PUT",
    "/repos/owner0/" + repo + "/collaborators/reader0",
    204,
    { permission: "read" },
  );
  console.log(
    "Use .lab/manual.local.json only in a private, unsynced Postman session.",
  );
}
