import newman from "./newman.mjs";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const collection = json("collections/triage.postman_collection.json");
const users = json(".lab/users.json");
const baseUrl = "http://127.0.0.1:43872/api/v1";
const headers = {
  Authorization: "token " + users.owner0.token,
  "Content-Type": "application/json",
};
const rows = [];
const smoke = process.argv.includes("--smoke");
const prove = process.argv.includes("--prove-failure");
if (prove)
  collection.item[0].item[0].event[0].script.exec.push(
    "pm.test('Injected failure',()=>pm.expect(1).eq(2))",
  );
function run(folder, env, iterationData) {
  return new Promise((resolve, reject) => {
    newman.run(
      {
        collection: structuredClone(collection),
        folder: folder.name,
        environment: {
          values: Object.entries(env).map(([key, value]) => ({
            key,
            value,
            enabled: true,
          })),
        },
        iterationData,
        reporters: [],
        silent: true,
        ignoreRedirects: true,
        timeoutRequest: 10000,
        timeout: 90000,
        insecure: false,
      },
      (error, summary) => {
        if (error || !summary)
          return reject(Error("Runner error in " + folder.name));
        resolve(summary.run);
      },
    );
  });
}
function report() {
  mkdirSync("reports", { recursive: true });
  const failures = rows.filter((r) => !r.ok).length;
  const safe = (text) =>
    String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const html = rows
    .map(
      (r) =>
        "<tr><td>" +
        safe(r.suite) +
        "</td><td>" +
        safe(r.name) +
        "</td><td>" +
        r.code +
        "</td><td>" +
        r.ms +
        "</td><td>" +
        safe(r.ok ? "Pass" : r.problem) +
        "</td></tr>",
    )
    .join("");
  writeFileSync(
    "reports/index.html",
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Issue API run</title><style>body{font:1rem/1.5 system-ui;color:#183047;max-width:64rem;margin:5% auto;padding:1rem}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:.6em;border-bottom:1px solid #bbb}th{background:#153650;color:white}</style><h1>Private issue triage</h1><p>Gitea 28.4.0 · ' +
      rows.length +
      " requests · " +
      failures +
      " failures</p><table><thead><tr><th>Suite</th><th>Check</th><th>HTTP</th><th>ms</th><th>Outcome</th></tr></thead><tbody>" +
      html +
      "</tbody></table></html>",
  );
  writeFileSync(
    "reports/api.xml",
    '<testsuite name="Triage" tests="' +
      rows.length +
      '" failures="' +
      failures +
      '">' +
      rows
        .map(
          (r, i) =>
            '<testcase classname="' +
            safe(r.suite) +
            '" name="' +
            i +
            " " +
            safe(r.name) +
            '" time="' +
            r.ms / 1000 +
            '">' +
            (r.ok ? "" : '<failure message="' + safe(r.problem) + '"/>') +
            "</testcase>",
        )
        .join("") +
      "</testsuite>",
  );
  writeFileSync("reports/results.json", JSON.stringify(rows, null, 2));
  if (!rows.length || failures) process.exitCode = 1;
}
async function execute(folder) {
  const repo = "triage-" + randomUUID().replaceAll("-", "").slice(0, 12);
  const path = "/repos/owner0/" + repo;
  const env = {
    baseUrl,
    repo,
    ownerToken: users.owner0.token,
    readerToken: users.reader0.token,
    outsiderToken: users.writer0.token,
  };
  const req = (method, suffix, data) =>
    fetch(baseUrl + suffix, {
      method,
      headers,
      body: JSON.stringify(data),
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
  const start = performance.now();
  const created = await req("POST", "/user/repos", {
    name: repo,
    private: true,
    auto_init: true,
  });
  if (created.status !== 201)
    throw Error("Create repository " + created.status);
  try {
    if (
      (
        await req("PUT", path + "/collaborators/reader0", {
          permission: "read",
        })
      ).status !== 204
    )
      throw Error("Grant access failed");
    const data =
      folder.name === "Invalid input"
        ? json("data/invalid.json")
        : folder.name === "Title boundaries"
          ? readFileSync("data/titles.csv", "utf8")
              .trim()
              .split(/\r?\n/)
              .slice(1)
              .map((length) => ({ length }))
          : [{}];
    if (
      folder.name === "Title boundaries" &&
      (!data.length || data.some((row) => !/^[1-9]\d{0,2}$/.test(row.length)))
    )
      throw Error("Expected small positive integer lengths");
    const result = await run(
      folder,
      env,
      folder.name === "Title boundaries" ? "data/titles.csv" : data,
    );
    let failed = 0;
    for (const e of result.executions) {
      const index = e.cursor.iteration;
      const problem = (e.assertions ?? [])
        .filter((a) => a.error)
        .map((a) => a.assertion)
        .join(", ");
      const ok = !!e.response && !problem && e.assertions?.length >= 2;
      if (!ok) failed++;
      rows.push({
        suite:
          folder.name +
          (data.length > 1 ? " " + (data[index].length ?? index + 1) : ""),
        name: e.item.name,
        code: e.response?.code ?? 0,
        ms: e.response?.responseTime ?? 0,
        ok: !!ok,
        problem: ok ? "" : problem || "Missing response or assertions",
      });
      if (!ok) console.error(e.item.name, e.response?.code, problem);
    }
    if (
      result.executions.length !== folder.item.length * data.length ||
      (result.failures.length > 0 && !failed)
    )
      throw Error("Incomplete run or script error");
    console.log(
      folder.name,
      result.executions.length,
      "requests,",
      failed,
      "failed,",
      Math.round(performance.now() - start),
      "ms",
    );
  } finally {
    if (
      (await req("DELETE", path)).status !== 204 ||
      (await req("GET", path)).status !== 404
    )
      throw Error("Cleanup failed");
  }
}
try {
  for (const folder of collection.item.slice(0, smoke ? 2 : undefined))
    await execute(folder);
} catch (error) {
  console.error("Suite stopped:", error.message.slice(0, 90));
  rows.push({
    suite: "Harness",
    name: "Provision, execute and clean",
    ok: false,
    problem: "Run interrupted",
    ms: 0,
    code: 0,
  });
} finally {
  report();
}
