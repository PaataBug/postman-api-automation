# Keeping Newman 6 runnable on Node 24

I reproduced nine affected packages in the original lockfile. Three direct advisory sources accounted for the remaining parent reports. The updated lockfile has zero findings from npm audit on 17 December 2026, including development packages. [Audit evidence](../evidence/audit.json) records the result. This is a point-in-time dependency check.

| Transitive dependency | Original        | Locked | Advisory                                                                 |
| --------------------- | --------------- | ------ | ------------------------------------------------------------------------ |
| @faker-js/faker       | 5.5.3           | 10.6.0 | [GHSA-qxc2-j82w-r537](https://github.com/advisories/GHSA-qxc2-j82w-r537) |
| csv-parse             | 4.16.3          | 7.0.3  | [GHSA-8cw4-87c7-c6xx](https://github.com/advisories/GHSA-8cw4-87c7-c6xx) |
| uuid                  | 3.4.0 and 8.3.2 | 11.1.1 | [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq) |

## Why the runner has two adapters

Newman 6.2.3 and its SDK still expect the older package interfaces. An override-only installation passed npm audit but crashed on faker.address.city before the first request. CSV v7 exports parse by name. Newman expects to call the imported module directly. UUID v11 still supports the v4 function used here.

Run **npm test** or **npm run smoke**. The project runner imports [newman.mjs](../scripts/newman.mjs). At startup, a temporary Node 24 resolution hook maps exactly two importer and specifier pairs to the local adapters. It deregisters in finally. No files under node_modules are patched. The adapters translate SDK property names and CSV invocation, while using the updated installed modules. The stock npx newman entry point bypasses these adapters and is unsupported for this dependency tree. Importing the collection in Postman does not require these adapters.

I exercised every SDK generator in this version, CSV quoting, GUID format and the actual CLI-independent Newman run, including CSV and JSON iterations. Generator tests assert availability, not identical fake data distributions. Deprecated category-specific image helpers now produce generic image URLs. The collection itself uses GUIDs. No generated image URLs are requested.

## Upgrade checks

1. Install with npm ci. Run npm ls --all and npm audit without excluding dev dependencies.
2. Run npm run compat. Keep the two import locations aligned with the locked SDK and runner. Run the API suite against the disposable lab and check the per-folder execution counts.
3. Run node scripts/run.mjs --smoke --prove-failure and expect exit 1. Verify cleanup. Rerun normally to restore a passing report.
4. When upstream supports these versions, remove each unnecessary override and adapter together. Repeat from a clean install. Never suppress audit findings or substitute another package solely to improve a scan.

Use npm audit --audit-level=moderate to enforce the dependency check. The installation still reports har-validator deprecation and the runner uses the deprecated fs.F_OK alias. Monitor those separately. Keep inputs trusted even with a clean audit.
