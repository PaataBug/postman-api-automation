# Test strategy and investigation notes

I treat a private issue as a release record. The main risks are an unauthorized status change, lost evidence and a reported success that does not survive a read. My reference points are [Gitea permissions](https://docs.gitea.com/usage/access-control/permissions/) and the [28.4.0 contract](https://github.com/go-gitea/gitea/blob/v28.4.0/templates/swagger/v1-swagger.generated.json). Application observations below apply to that pinned build.

## Operating rules

- Entry requires an isolated instance reporting 28.4.0, disposable users and an empty namespace. Use npm run up from a fresh checkout. The service binds to port 43872 only on loopback.
- Each run uses random repository names and synthetic issue text. Generated IDs live only as long as the relevant workflow. Delete each owned repository and verify a subsequent 404. If the process is killed, destroy this lab with npm run down before restarting.
- For exit I require all selected checks, verified cleanup, no unexpected retries and an investigation of every failure. Keep the sample reports tied to the exact build and describe exceptions. Never use skipped tests as passes.
- Automate stable, high-impact rules with a clear oracle. Keep exploratory usability, assistive technology testing, real devices, language quality and questions about business intent in a manual charter. Git transport, mail delivery, third-party identity, load testing and real customer data are outside scope.
- Triage by checking provisioning first, then reproduce the smallest action outside the failing test. Compare contract, displayed state and independent GET. Capture actor, inputs, build, expected rule, observed state and risk. Record ambiguous requirements separately.

## Access decision table

| Actor          | Read private issue | Close another user's report |
| -------------- | ------------------ | --------------------------- |
| Owner          | Yes                | Yes                         |
| Writer         | Yes                | Yes                         |
| Reader         | Yes                | Denied                      |
| Uninvited user | Hidden             | No access                   |

The table describes intended policy. The matrix below identifies the exercised parts.

## API coverage

| Risk                                  | Folder and oracle                                                                                                              | Technique                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| P0 Disclosure or unauthorized changes | Access checks anonymous and invalid credentials, reader GET, forbidden PATCH, owner readback and an outsider 404               | Decision table              |
| P0 False success                      | Lifecycle captures the issue index and checks open, closed and reopened states                                                 | State transition            |
| P1 Lost or duplicated data            | Create and delete a comment, check 404, replace labels twice and verify one matching label                                     | Idempotency and consistency |
| P1 Misleading lists                   | Discovery compares two pages and a filtered query against the original title and total count                                   | Known dataset               |
| P1 Malformed submissions              | Invalid input sends absent, empty, null, numeric, array and malformed JSON. Expect 422, a structured message and an empty list | Equivalence partitioning    |
| P1 Silent truncation                  | Title boundaries sends 1, 254, 255 and 256 ASCII characters. Compare POST and GET values                                       | Boundary analysis           |

## Investigation · title overflow

1. Create a private repository as the owner and submit an issue with a title containing 256 identical ASCII letters.
2. Record the 201 response, capture the issue number and retrieve that issue independently.
3. Compare both titles with the submitted value.

I observed 252 letters followed by U+2026 in both responses. A second direct client reproduced the 253-character result. At 255 characters the original text survived. The UI caps input at 255. An API client could lose the distinguishing suffix of a defect reference. I would ask whether to reject overflow with validation feedback or document normalization. The published contract requires a title but does not establish an overflow policy. This is a compatibility observation and product question. The regression asserts the actual marker so future changes receive review.

## Execution record and limitations

On 17 December 2026, each of three consecutive full evidence runs completed 47 requests with zero failed requests. This includes repeated data rows. [HTML](../evidence/index.html) and [JUnit](../evidence/api.xml) show one run. A separate injected assertion produced exit 1. The request timeout is a liveness guard. Response times are observations, not a performance guarantee. The suite uses scoped personal tokens without OAuth refresh. It does not test natural expiration or every possible role combination. The supplementary collection is excluded from these totals.
