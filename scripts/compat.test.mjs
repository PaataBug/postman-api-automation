import "./newman.mjs";
import { createRequire } from "node:module";
import { test } from "node:test";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
test("Every SDK generator produces a value with modern dependencies", () => {
  const generators = require("postman-collection/lib/superstring/dynamic-variables.js");
  const failures = [];
  for (const [key, entry] of Object.entries(generators)) {
    try {
      assert.notEqual(entry.generator(), undefined);
    } catch {
      failures.push(key);
    }
  }
  assert.deepEqual(failures, []);
  assert.match(generators.$guid.generator(), /^[a-f0-9-]{36}$/);
});
test("Legacy callback handles CSV quoting", async () => {
  const parse = require("./csv-compat.cjs");
  const rows = await new Promise((resolve, reject) =>
    parse('value\n"a,b"\n', { columns: true }, (err, data) =>
      err ? reject(err) : resolve(data),
    ),
  );
  assert.deepEqual(rows, [{ value: "a,b" }]);
});
