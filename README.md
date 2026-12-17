# What did the API actually save?

**Postman v2.1 · Newman · JavaScript · Docker**

I sent Gitea a 256-character ASCII title and received HTTP 201. A separate read returned 252 characters and an ellipsis. I use this case to show how a successful response can hide a change to the submitted data.

[Explore the interactive report](https://paatabug.dev/work/api-automation/) · [Local execution evidence](evidence/index.html) · [Coverage and findings](docs/strategy.md) · [Lab and cleanup](environment/README.md)

## Run locally

Use Node.js 24 LTS, npm 11, Docker with Linux containers and Compose v2 or later. Reserve loopback port 43872. The first run downloads the pinned Gitea image. No remote account or service credentials are needed.

```sh
npm ci
npm run up
npm run smoke
npm test
npm run down
```

Run the final command even after a failure. It removes this lab's Docker volumes and temporary accounts. Run from the repository root. Do not share a lab across concurrent commands. Use reviewed collections and inputs only. See the dependency note below.

## Design

I configured Gitea to search issues directly in SQLite. The search test queries a newly created issue immediately, so it needs to see committed data without waiting for a separate search index to update.

```mermaid
flowchart LR
    Runner --> Setup[Private repository and actors]
    Runner --> Newman
    Newman --> Collection
    Data[JSON and CSV] --> Newman
    Collection --> Gitea
    Newman --> Results[Sanitized evidence]
    Gitea --> SQLite
```

I keep business checks in the collection so they work in Postman too. Node manages the repository lifecycle outside the request chain. A failure in the middle of a folder cannot skip the runner’s finally block. I chose the v2.1 format for a local, lockfile-controlled runner. Native Git v3 collections require a different runner.

| Path                         | Responsibility                                     |
| ---------------------------- | -------------------------------------------------- |
| collections                  | Importable requests, schemas and tests             |
| scripts/run.mjs              | Newman orchestration, cleanup and redacted reports |
| data                         | Invalid JSON inputs and ASCII lengths              |
| environments                 | Blank local environment template                   |
| examples/fakerestapi         | Separate collection review and rewrite             |
| compose.yaml and environment | Pinned Gitea 28.4.0, provisioning and teardown     |
| evidence                     | Recorded local results with no credentials         |

## Execution and diagnostics

```mermaid
flowchart LR
    Install --> Provision --> Folder --> Verify
    Verify --> Cleanup
    Verify -->|Failure| Cleanup
    Cleanup --> Report --> Exit
```

- `npm run smoke` selects Access and Lifecycle. `npm test` runs all five folders. Read reports/index.html, reports/api.xml or reports/results.json. Every row represents one request. Assertion labels identify the failed business rule.
- `node scripts/run.mjs --smoke --prove-failure` adds one failing assertion in memory and should exit 1. Rerun normally to replace that diagnostic report.
- Run `npm run lint` and `npm run format` before review. Collection scripts execute in the Postman sandbox during the suite.
- **Manual Postman run.** After npm run up, run `node scripts/manual.mjs`. Import the collection and .lab/manual.local.json into an isolated, unsynced local session. Use Collection Runner for one folder. Select data/invalid.json for Invalid input or data/titles.csv for Title boundaries. Remove that environment and run `node scripts/manual.mjs clean`. Repeat setup before each folder. Never sync or export the generated secrets. Use Newman if a private local session is unavailable.
- **Dependency checks.** Run `npm run compat`, `npm ls --all` and `npm audit`. The locked tree uses patched Faker, csv-parse and UUID versions. Use the project scripts because stock Newman 6 expects older interfaces. [Compatibility and advisories](docs/dependencies.md) explains the two import adapters and their limits.

## Verification

[![Verify on main](https://github.com/PaataBug/postman-api-automation/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/PaataBug/postman-api-automation/actions/workflows/checks.yml)

Pull requests run the smoke collection. Pushes to main and Monday runs exercise the full Newman suite. Each run also checks dependency security and compatibility.

I recorded the reports in this repository locally. For hosted results, open the badge and select a run. GitHub keeps the attached reports for seven days.

## Troubleshooting and next steps

- Lab already exists or startup failed? Check Docker, port availability and `docker compose ps`. Run `npm run down` before recreating this disposable lab. Do not paste container logs into tickets.
- Unexpected 401 or 403? Recreate the lab and check which account and permission the test requires. Do not grant global administrator access.
- An unexpected 404 can represent hidden private data. Check the owner control request before treating a resource as missing. Next, compare a newer Gitea version against the recorded title behaviour and evaluate a supported runner upgrade.

## Attribution

I wrote the automation for a synthetic local lab. [Gitea](https://github.com/go-gitea/gitea/tree/v28.4.0) is MIT licensed. [Newman](https://github.com/postmanlabs/newman) uses Apache-2.0. The FakeRESTApi example references a public interface only. Third-party components retain their own terms. All rights reserved for the original project material. No open-source license is granted.
