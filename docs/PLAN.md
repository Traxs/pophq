# POP HQ build plan

The order of work, from first commit to launch. Each milestone ends with something deployed and tested. Story and requirement IDs (e.g. `EVT-05`, `FM-11`) refer to the build spec. Tick items off in the PR that completes them.

**Rules for every task:** unit tests with the change, integration tests for anything touching data or auth, runs locally first (`npm run dev:up`), no secrets in Git.

## Milestone 0: First slice (done)

- [x] Repo scaffold: workspaces, gitleaks pre-commit hook + CI, Dependabot, CODEOWNERS, PR template, SECURITY.md
- [x] Local stack: DynamoDB Local, mock sign-in (test personas), Discord sink; `dev:up`, `dev:reset`, `dev`
- [x] API: token check (OIDC discovery), game accounts, login links (one login per account), X-Account-Id check (FM-04)
- [x] Power reports as typed measurements, corrections (`supersedesReportId`), current values
- [x] Race-condition tests: duplicate Player ID, double link, double correction, transferred account (FM-12)
- [x] Web app: sign-in, account switcher, Home to-dos, Power page (trend, change, history, update sheet), officer Members table
- [x] Dev tools (local only): add members, backfill history, report round, reset
- [x] **First commit and push to `main`**, then CI runs once

## Milestone 1: Deployment pipeline, GitHub push to AWS (in progress)

Live: every push to `main` deploys through the pipeline to the default CloudFront URL, with a smoke test after each deploy.

Goal: every merge to `main` deploys automatically to AWS account 529088263366 (eu-central-1), and the app answers on a CloudFront URL.

- [ ] P1.1 Pre-build AWS check (half a day): CloudFront flat-rate plan in CDK, REST API Lambda authorizer with usage-plan keys, CodeDeploy canary + pre-traffic hook, Lambda code signing, Cognito Discord federation + pre sign-up trigger, current prices
- [ ] P1.2 AWS account baseline (owner, in the console): root MFA, IAM Identity Center access, billing alerts, Cost Anomaly Detection, Lambda concurrency quota increase request (10 -> 1,000)
- [x] P1.3 `infra/` CDK app (TypeScript): `PopHqPipeline` stack and a `Prod` stage with the `PopHq` app stack; cdk-nag (AwsSolutions) runs in the app and in the stage; stack tests. The `Cert` stack (us-east-1) arrives with the domain in P2.1
- [x] P1.4 CDK bootstrap in eu-central-1 and us-east-1
- [x] P1.5 GitHub connection: CodeConnections to `Traxs/pophq` through the AWS Connector app installed on the Traxs org (only this repo); a personal-account installation sends no push events
- [x] P1.6 Pipeline stack: CDK Pipelines, trigger on push to `main`, synth step runs `npm ci`, lint, unit tests, `cdk synth`; self-updating
- [x] P1.7 App stack v0: DynamoDB table (PITR, Streams, deletion protection, RETAIN), API Lambda (Node 24, arm64, Hono via `lambda.ts`), API Gateway REST, S3 web bucket + CloudFront with OAC, `/v1/*` routed to the API; default `cloudfront.net` domain until `pophq.fyi` is bought; minimal invite-only Cognito user pool so the API has a token issuer (hardened in Milestone 2)
- [x] P1.8 Web deploy: build `web/`, upload to S3, CloudFront invalidation; `index.html` and `config.json` revalidated, hashed assets cached for a year and never pruned (FM-15); sign-in settings from runtime `/config.json`
- [x] P1.9 Post-deploy smoke test in the pipeline: `/v1/health`, the web page, `config.json`, and `/v1/me` returns 401 without a token
- [ ] P1.10 PR checks in GitHub Actions: `cdk synth` + cdk-nag (done); `cdk diff` against prod via a read-only OIDC role (no AWS keys in GitHub)
- [ ] P1.11 Repo settings after the first push: `main` ruleset (PR, required checks, no force-push), secret scanning + push protection, CodeQL, dependency review, private vulnerability reporting, Actions read-only + SHA pinning, fork approval for all outside contributors
- [x] P1.12 Cost guard: AWS Budget ($10 alerts), kill switch as an SSM flag checked by the API and tripped at $15, raised to $20 with P2.1 (FM-13); API key only CloudFront sends + usage plan quota of 20,000 requests/day as a hard cost ceiling. Excluding domain registration from the budget (FM-27) moves to P2.1
- [x] P1.13a CodeDeploy canary: new API code serves 10 % of requests for 5 minutes; an error alarm rolls it back and fails the deploy (PLT-02)
- [ ] P1.13b Lambda code signing (PLT-07): needs a signing step for the CDK asset in the pipeline (AWS Signer profile + signing job), otherwise enforcement blocks every deploy
- [ ] P1.13c Pre-traffic hook running integration tests against the new version before it takes traffic

## Milestone 2: Identity and edge in production

- [ ] P2.1 Buy `pophq.fyi` in Route 53; hosted zone; ACM certificate (us-east-1); exclude domain registration from the budget (FM-27)
  - [x] CDK ready behind `SITE` in `infra/lib/config.ts`: `PopHqSiteCertificate` stack (us-east-1, DNS-validated, apex + www), CloudFront alias, Route 53 A/AAAA alias records, Cognito callback and logout URLs for both origins during the move, cdk-nag acknowledgements for the pipeline's us-east-1 replication bucket
  - [x] Domain registered 2026-09-27 (privacy protection on all contacts), hosted zone `Z024603319A9CK1ZSXZM4`, `SITE` filled in
  - [x] FM-27: kill switch raised from $15 to $20 so the registration month (about $15 with VAT and deploys) cannot trip it
  - [x] FM-27: every POP HQ stack carries the cost allocation tag `Project=pophq` and the budget counts only that tag, so domain registration (untagged) and the account's other projects no longer count. The account-wide cap lives outside this repo
- [ ] P2.2 CloudFront on the flat-rate Free plan with WAF (5 rules), security headers policy (CSP, HSTS, frame-ancestors); origin verification (FM-31) is done via the CloudFront-only API key, and moves into the Lambda authorizer with P2.5
- [ ] P2.3 Cognito user pool (Essentials): email one-time code, passkeys, self sign-up off, SMS off, deletion protection; managed login on the custom domain; limit the web client to the auth flows the hosted login needs
- [ ] P2.4 SES: domain verification, DKIM/SPF/DMARC, production access (FM-32)
- [ ] P2.5 Lambda authorizer: Cognito JWT (check `token_use` and `client_id`; the v0 API only checks issuer and signature), context with principal/groups/linked accounts, 60 s cache keyed on `Authorization` + `X-Account-Id` (FM-03, FM-04, FM-07); usage plans (people 10k/day)
- [ ] P2.6 Officer MFA (TOTP), groups `player` / `officer` / `owner` (ID-06, ID-07)
- [ ] P2.7 Log in with Discord: OIDC wrapper Lambda, Pre sign-up trigger rejects unlinked identities (FM-06), account linking from a signed-in session (ID-04)
- [x] P2.8 Web: Cognito sign-in in production, refresh-token handling with one tab refreshing at a time (FM-16)
- [x] P2.2a Strict Content Security Policy and security headers on CloudFront (brought forward from P2.2 with the decision below)

## Milestone 3: Data foundation

- [ ] P3.1 Item metadata everywhere: version, updatedBy, via, changeId, reason; ETag / If-Match with 412 (DATA-03)
- [ ] P3.2 Idempotency keys scoped to principal + route + body hash (FM-05)
- [x] P3.3a History pipeline: every change streams into a put-only History table with who/when/how/what; retries can't duplicate; failures park in a dead-letter queue (FM-01, DATA-04). Locally the dev server polls DynamoDB Local's stream and runs the same handler
- [x] P3.3b Timeline API: `GET /v1/accounts/:pid/timeline` (own account, or any for officers), paged
- [ ] P3.3c Nightly reconcile of the version chain, and timelines for events and answers in the UI
- [ ] P3.4 Firehose -> Parquet lake (long format, FM-22), Glue catalog, Athena workgroup with 50 MB scan limit; nightly incremental export
- [ ] P3.5 `asOf` reads and timelines from the History table (DATA-02)
- [ ] P3.6 Personal data: per-subject data keys in a separate Keys table (no PITR/exports), envelope encryption, erasure by key deletion (FM-02, DATA-05)
- [ ] P3.7 Transactional outbox: outbox items written in the same transaction, relay to SQS FIFO, sender Lambda for Discord with `allowed_mentions` off, retries, DLQ (FM-19, FM-20, INT-01..03)
- [ ] P3.8 Evidence registry: presigned POST, finalize (size, type, SHA-256, EXIF strip, pixel cap), `incoming/` expiry (FM-14)
- [ ] P3.9 Roster summary item instead of one query per account (from Milestone 0)

## Milestone 4: Membership lifecycle and officer inbox

- [x] P4.1a Officer invites: an officer creates a 256-bit, hashed-at-rest, Player-ID-bound, single-use 24-hour link; the player chooses Cognito email OTP or a private login name and Cognito-enforced password; atomic redemption, permanent lifecycle audit, Members autocomplete and profile prefill
- [x] P4.1c Audited password recovery: R4/R5 reset only password-based logins after recording a reason; a fresh one-time credential is shown once, existing Cognito sessions are revoked, and requested/completed/failed outcomes remain in the member's officer-visible access history
- [ ] P4.1b Access requests with profile screenshot, officer approval, bulk approve (ID-01, ID-02, FM-26, LCH-01) — for people who already have a login (alts, re-links); needs evidence uploads (P3.8)
- [x] P4.2 Seat cap of 100 logins with a conditional counter (FM-08); shown on the Members page; `npm run admin -w api -- backfill-seats` counts logins created before seats existed
- [ ] P4.3 Alt linking with verification and conflict handling (ID-12)
- [x] P4.4 Transfer out / welcome back from the member profile: one audited action atomically updates the main and every linked secondary account, suspends/restores the retained Cognito login, signs out existing sessions, and preserves all account history (ID-08, ID-09, FM-07)
- [ ] P4.5 Archive after 12 months, owner erasure (ID-10, ID-11)
- [x] P4.6a Roster edits: rank, membership, name, alliance and an officer's note, changed where officers already look (ROS-01..05). Ranks and membership are inline in the Members table, because almost every account arrived from an import without either
- [ ] P4.6b Officer inbox with badges and Discord notes (OFC-01)
- [ ] P4.7 Dev tools: simulate access requests, transfers and returns

## Milestone 5: Events, lineups and attendance

- [x] P5.1a Events with kind (Foundry, Bear, SvS, Other), start time and answer deadline (EVT-02); officers can edit an event afterwards
- [x] P5.1b Answers close a set number of days before the start, per type (Foundry three days, because officers register people in game afterwards), at the end of that day in the officer's time zone; overridable per event
- [x] P5.1c Legion sessions: a Foundry is one event with two legions; a player signs up for exactly one, and switching replaces the earlier pick. Officers see counts and lists per legion
- [x] P5.1d Officer-defined event types (EVT-01): each carries its lead time, its parts and a strategy template; the four POP plays today are written on first use
- [x] P5.3b Event page: parts with capacity (Foundry 30 starters + 10 subs, set per event), how full each is, who signed up, and an honest estimate of your role by Foundry strength until officers publish the lineup
- [x] P5.3c Officer table on the event page: answer, legion, Foundry strength, power, furnace, last report, with totals per legion, plus six-month graphs: strength as the monthly level, attendance as a three-month trailing average
- [x] P5.3d Split capacity bar: starting places and substitute places are shown separately, because a substitute place is not a free place
- [x] P5.2 Answers per game account with the deadline checked in the same write (EVT-03, FM-09); players answer for their own accounts, officers for anyone
- [x] P5.3a Officer view: counts and lists by answer including who has not answered (EVT-04); battle time, furnace and Helios columns still to come
- [x] P5.4 Lineups: one item per session, versioned, capacity enforced in the write (EVT-04, EVT-05, FM-10); every member sees the published lineup with their own entry highlighted, and it replaces the estimate everywhere
- [x] P5.5 Strategy versions on the event page (EVT-06): one versioned plan per session, safe paragraphs/bullets/bold rendering, and assignments tied to the published lineup
- [x] P5.6a Attendance (EVT-07): officers record present / absent / excused / unknown per game account and part; recording again replaces the earlier record and the old one stays in the history. Reliability is the share of kept commitments over the last ten checked events, and feeds the lineup ranking
- [x] P5.6b Event results: officers record a versioned result per session with outcome, scores, matchup totals, opponent count, notes and optional per-player points; aggregate results are member-visible while individual points are private to that member and officers
- [ ] P5.6c Attendance and results from screenshots via Hermes (EVT-08); needs evidence uploads and the agent API
- [ ] P5.7 Reminders every 15 minutes from due-reminder index, versioned keys (EVT-09, FM-18); not-answered list
- [x] P5.8a Dev tools: demo events with legions, a published lineup and strategy, and random answers that pick one; outcome tools follow with P5.6
- [ ] P5.9 Foundry map with zones (EVT-10, Should)

## Milestone 6: SvS buff slots

- [x] P6.1 SvS rounds with three buff days and 48 slots each (BUF-01); Construction/Research/Training default to the Monday, Tuesday and Thursday of the SvS week and are editable per round
- [x] P6.2 Preferences, up to 3 ranked times per day plus "any time" and "can't this day", locked at the deadline in the same write (BUF-02, FM-09); demand per slot is visible to everyone while choosing
- [ ] P6.3 Planning board with demand, conflicts, unassigned list (BUF-03); the assignment transaction enforcing one slot per person per day and two per round (FM-11)
- [ ] P6.3b Kudos in the officer UI: awarding, and the decayed score on the board next to attendance and strength
- [ ] P6.4 Guests from other alliances (BUF-04); publish with plan version check (BUF-05); my slots on Home (BUF-06)
- [ ] P6.5 Change / swap requests (BUF-07); calendar file (BUF-08)
- [ ] P6.6 Dev tools: generate preferences; auto-assign by attendance score in shadow mode (BUF-09)
- [x] P6.7 Fortress/Stronghold reward inventory: R4/R5 register the full reward haul in one bulk form, including chests, speedups, combat buffs, shards, teleports and Stronghold materials; every member can see the ranked eligible recipients; R4/R5 split quantities among the eligible group, with stock decremented atomically and an immutable recipient record
- [x] P6.8 Recurring reward history: every takeover haul has a durable batch id; R4/R5 see active inventory separately from cycle-grouped history with original/remaining quantities and recipient amounts/timestamps, while legacy pools are grouped without migration
- [x] P6.9 Member reward explanation: assignment freezes the recipient's eligibility position, weighted score and participation/strength/kudos inputs; Home shows what the acting account received and an expandable explanation, private to that recipient and R4/R5
- [x] P6.10 Member eligibility transparency: Home shows eligible/waiting status, live place and cutoff, total score, and exact participation/strength/kudos arithmetic; the Kudos section shows the decayed total, every active award/correction with original/current value, reason, decay progress and days remaining, plus expired history
- [x] P6.11 Upcoming member rewards: Home labels confirmed assignments from the newest Fortress takeover cycle as "Coming to you" with exact quantities and saved eligibility reasons; historical cycles cannot appear as upcoming

## Milestone 7: Officer console completion

- [ ] P7.1 Change log browser and validated revert (OFC-03)
- [ ] P7.2 Settings: webhooks (write-only), alliance codes, scoring window (OFC-04)
- [ ] P7.3 Proposals: review diff, bounded size, stale check, no self-approval (OFC-02, FM-35)
- [ ] P7.4 Owner status panel: spend, quotas, kill switch (OFC-06)

## Milestone 8: Metrics and exports

- [ ] P8.1 Named Athena metrics with explicit cohort, denominator and baseline rules (power-growth, top-gainers, stale-reports, attendance-rate, answer-vs-actual, identity-changes, buff-history, buff-fairness)
- [x] P8.2a Charts: player power over time (own page) and alliance growth with top growers, not-growing and never-reported (MET-01), officer-only; plain SVG chart with tap-for-value and a hidden data table for screen readers
- [ ] P8.2b Attendance and event-outcome charts (need those features first); async jobs for slow queries (FM-24)
- [ ] P8.3 Exports: sync CSV/JSONL and async bulk with `asOf`, row budget reservation (MET-05, FM-25)

## Milestone 9: Agent API and Hermes skill

- [x] P9.1a Issuer-bound bot tokens: officers issue/list/revoke one-time 256-bit credentials; `all:read` plus optional `results:write`, live issuer-group/account checks, five active per officer, 90-day maximum and 30-day unused expiry (AGT-01)
- [ ] P9.1b General bot-token platform: HMAC pepper in SSM, agents-off switch, and persistent automatic revocation records on officer demotion (AGT-01, AGT-05)
- [x] P9.2a Bot route guard: bot credentials may use normal GET routes as their issuer plus result discovery/context, are refused from browsers, and normal POST/PUT/PATCH/DELETE routes reject them
- [x] P9.2b Guarded event maintenance: officer-issued bots with `events:write` may preview and idempotently apply event creation (including historical dates) and event/session metadata edits; existing session ids are durable, edits use a preview hash, and normal web writes remain forbidden
- [x] P9.2c Guarded historical backfill: `history:write` imports stable typed measurements, historical signups, attendance, lineups and tactics; other exact source facts remain immutable typed records, and hash-verified evidence bytes live in a private retained/versioned bucket
- [x] P9.2d Guarded reward registration: current POP R4/R5 users may issue `rewards:write`; bots preview and idempotently apply one complete Fortress/Stronghold inventory haul with stable batch ids, while recipient assignment remains officer-only in the web app
- [ ] P9.2e Output guards for untrusted text, row budgets, request/write quotas and scopes for other data families
- [x] P9.3a Result writes: exact dry-run diff by default; apply requires reason, expected version and an atomically stored idempotency key
- [x] P9.3b Phase-specific SvS/KOI scores: preparation and castle-battle points are versioned independently from signup sessions and team results; officer UI and guarded bot preview/apply preserve partial coverage, provenance, privacy and exact integer scores
- [ ] P9.3b Inbox proposals for large/sensitive changes and `lineup:write` for Hermes (AGT-03, EVT-05)
- [ ] P9.4 OpenAPI 3.1 published; `/v1/guide`
- [x] P9.5a Result-focused Hermes skill: checksummed `state2612` SKILL.md, result API reference and standard-library `s26` CLI with doctor/context/preview/apply (AGT-04)
- [x] P9.5a.1 Guarded exact-ID alias repair: structured provenance, operational resolver readback, collision-safe preview/apply and a preview-only confirmed-alias fixture
- [ ] P9.5b Generate all references from OpenAPI and publish a checksummed full-feature release
- [ ] P9.6 Negative and prompt-injection test suites (SEC tests in Failure review)

## Milestone 10: Hardening and launch

- [ ] P10.1 Playwright end-to-end tests on phone and desktop in CI
- [ ] P10.2 Security review against OWASP LLM/agentic guidance; half-day Hermes red-team session
- [x] P10.3a Hermes bundle import: dry run by default, stable ids so repeating changes nothing, accounts without a numeric Player ID reported instead of invented, imported membership stays "unknown" (LCH-04)
- [x] P10.3b Import events, attendance and sign-ups: one event per day with a part per legion; attendance keeps its own date, source and evidence; sign-ups for events that already started are refused and counted, never forced
- [x] P10.3c Import name history, alt links, published lineups and event outcomes
- [ ] P10.4 Launch: officers first, launch post, bulk approval, first-report push (LCH-02)
- [ ] P10.5 Archive the Cloudflare app's D1 data as CSV, then retire it with the owner's go-ahead (LCH-03)

## Decisions made during the build

- **2026-09-22, result rows are attendance evidence:** a confirmed score above zero proves that account participated, even when attendance was not separately imported. A player row deliberately included in an approved R4/R5 bot result is also trusted, including an explicit zero; omitted rows remain unknown and missing values must never be invented as zero. Historical Foundry L1/L2 events on the same UTC day count as one opportunity, and a partial result never marks unlisted members absent. Hermes imports visibly listed participants as `present` attendance alongside exact result points or preserved rounded performance.
- **2026-09-27, attendance coverage depends on the event:** Foundry and Canyon expose the complete participant list to R4/R5 officers, so a fully ID-reconciled bot review may explicitly mark every alliance account present or absent. SvS, KOI and FDT expose only a statewide Top 100 across all alliances; listed POP players prove presence, while every omitted member remains unknown. Unresolved visible identities prevent a review from being complete.
- **2026-09-22, Fortress and Stronghold rewards are inventory, separate from SvS ministry slots:** one takeover can produce several officer-distributed pools: allocatable chests, speedups, combat buffs, hero shards, teleports, materials/components and Fire Crystals. R4/R5 register the complete haul with one shared source and acquisition date; each pictured preset remains editable. Eligibility uses the transparent fairness score—**0.6 × participation + 0.2 × normalized Foundry strength + 0.2 × kudos share**—without time preferences because these are inventory awards rather than booked ministry times. The top 40 unassigned accounts are eligible. Every member sees the ordering and eligibility; only officers see the private score inputs. An R4/R5 may split a pool into variable quantities, while each assignment stays immutable and consumes stock atomically.
- **2026-09-22, participation replaces attendance as the measure of reliability:** attendance only saw events where an officer recorded who turned up, so somebody who never answered anything had no records, no rate — and the buff score read a missing rate as *fully reliable*. The most disengaged member scored the same as the most dependable. Each past event is now **attended** (full credit), **no-show** after signing up (zero at **double** weight, because a slot was planned around them), **unregistered** (zero at **half** weight — disengagement, not a broken promise), or not counted at all (excused, unchecked, or an honest "can't make it"). An event from before an account was known counts only where there is evidence about it, so an imported roster is not blamed for silence predating it while the attendance imported alongside it still counts.
- **2026-09-22, the roster is edited in the table, not in a form:** 95 of 96 production accounts arrived from imports with no rank and membership "unknown", which quietly made reliability invisible (it is hidden below R4) and treated nearly everyone as an unconfirmed member. Rank and membership are therefore inline selects in the Members table — a form per member would have meant ninety-odd round trips. Archiving stays out: it is a retention decision with its own rules (P4.5), not a roster edit. "Guest" is not offered as a membership on its own, because a guest belongs to another alliance and the two are set together.
- **2026-09-22, event checklists are timed jobs with an owner:** the legacy app kept a free-text checklist per event. Here each job hangs off one of the event's own moments — answers open, answers close, the start — with an offset, so moving the event moves every job with it. The jobs come from the event type and become the event's own copy on creation, so editing one event never touches the template. One officer owns an event and Home tells them what is theirs, but **any** officer can tick a job off, because jobs still have to get done when the owner is asleep; the tick records who did it. "Overdue" means the chance has gone, which only applies to jobs due before the battle: recording who turned up stays due however late it is. Home lists only what can still be done, so a missed job lives on the event page rather than nagging for ever.
- **2026-09-21, troops are three types, each with a level and Helios:** Helios was one metric with the values None / Soon / Infantry / Lancer / Marksman / All, which forced a choice between troop types. In the game a troop type has an FC level, capped by the furnace, and Helios is an extension on top of it — so somebody can hold Helios on all three at once. It is now `troop_level_<type>` plus a `helios_<type>` flag per type. A report records both the yes and the no, because sending only the ticks would leave a previous "yes" standing as the current value and the box could never be unticked.
- **2026-09-22, the event taxonomy is Foundry, SvS, KOI, FDT, Canyon and Tundra League:** the Bear hunt runs every other day, needs no sign-up, and becomes a scores fixture instead (its type is archived, so past bear events still resolve). SvS, King of Icefield (KOI) and FDT ask **Full time / First half / Last half**, which is the parts mechanism, not a new answer vocabulary. KOI is the monthly state-internal counterpart to cross-state SvS and remains a separate attendance/analytics category. Canyon and Tundra League are an RSVP: one button to join, the same button to drop out, and no "maybe" — an officer cannot plan on a maybe. Lead times for FDT, Canyon and Tundra League start at a day and are still to be settled per type.
- **2026-09-21, who gets a buff slot:** a weighted score rather than officer instinct or first-come — **0.6 × attendance rate + 0.2 × (Foundry strength ÷ strongest) + 0.2 × kudos share**. Attendance leads because a buff slot is a promise to be online at a time; unknown attendance counts as reliable, as in the Foundry lineup. A first choice still beats a second choice before the score is consulted, so the ranking respects what people actually asked for.
- **2026-09-21, how many slots one person gets:** one per buff day and **at most two across the round**, so the good hours reach more people. The cap is per *person*, not per game account — the only rule in POP HQ that keys on the login rather than the account, because someone with three alts should not take three slots.
- **2026-09-21, kudos:** officers award points with a reason for what the numbers cannot see, and each award **decreases linearly to zero over 90 days**, so nothing older than 90 days affects eligibility. Awards are immutable; a mistake is corrected by awarding the opposite, which keeps the history honest.
- **2026-09-20, bot reads follow the person and writes stay narrow:** a bot token can call every normal GET route using its issuer's live Cognito groups and linked accounts, so it sees exactly what that person sees and demotion reduces access immediately. Normal write routes reject bot tokens. The only bot write is a result update, which previews an exact diff unless the bot supplies `apply=true`, a reason, the current version and an idempotency key. Browser-origin bot requests are rejected. The initial 256-bit random secrets are stored as SHA-256 hashes; the broader token platform still adds the specified SSM HMAC pepper, quotas and global agents-off switch.
- **2026-09-20, Foundry is a signup rather than a generic RSVP:** a member is signed up for L1, signed up for L2, or not signed up. Picking the other legion replaces the earlier choice, and “Withdraw signup” records a deliberate not-signed-up response so officers can still distinguish it from no response. Members may switch or withdraw until answers close; officers retain the existing until-start override.
- **2026-09-20, results are per session and player points stay private:** each legion has its own versioned outcome, score and matchup facts. All members see those aggregate facts; an individual sees only their own points, while officers see and edit the complete points list. Screenshot extraction remains separate until evidence and agent plumbing exist.
- **2026-09-20, strategy is the work behind the lineup (P5.5):** a lineup selects starters and substitutes; a separately versioned strategy gives one session its plan and assigns selected accounts as Holder, Looter, Substitute Looter or Farmer, with optional duty and note. Members see the plan and assignments, with their own row highlighted. Strategy text deliberately supports only paragraphs, `-` bullets and `**bold**`, rendered as React text without HTML or a Markdown library.
- **2026-09-20, a published lineup is a decision, not a ranking (P5.4):** officers publish one lineup per part, and it then replaces the estimate everywhere — the member's pill, the capacity meter and the officer table. Order inside a role is the order officers see, so nobody has to drag rows on a phone. Publishing sends the version that was edited: a second officer who publishes from a stale page is told to reload instead of quietly overwriting the first. Officers may pick someone who never answered; that person is marked "didn't answer" rather than hidden.
- **2026-09-20, who starts and who substitutes:** ranked by **0.7 × (Foundry strength ÷ strongest signed up) + 0.3 × attendance rate**. Unknown attendance counts as fully reliable, so nobody is punished for missing data; until attendance is tracked the ranking is strength alone. It is shown as an estimate everywhere until officers publish the lineup (P5.4).
- **2026-09-20, sign-up list visibility:** every member sees who signed up with their Foundry strength and likely role, because that is what decides the lineup. The reliability (attendance) score is officer-only, as are power, furnace, notes and the change log.
- **2026-09-20, the answer lock binds members, not officers:** after the deadline members can no longer change their answer, while officers (and later Hermes tokens) keep editing who is coming until the event starts, recorded as an officer entry.

- **2026-09-19, POP HQ is the record, Hermes is the reasoning:** Hermes pulls roster, power, events, attendance and history to build strategy, and writes back only as **proposals** an officer accepts (recorded as "via agent, approved by X"). Data arrives from four sources: members themselves, Hermes reading screenshots, officers typing for others, and occasional CSV import.
- **2026-09-19, conflicting values:** the newest observation of a value wins, whoever reported it; the previous one stays in the timeline with its source and time. Ordering is by observed time, then recorded time, then record id.
- **2026-09-19, who sees what:** members see their own timeline and charts only; officers see every member's history, the change log, notes and alt links.
- **2026-09-19, retention:** every observation is kept in full, no summarising. At alliance size this is a few thousand records a year.
- **2026-09-19, event outcomes are stored:** our and the opponent's matchmaking power, opponent count, result, notes and per-player points where known, with their evidence.

- **2026-09-19, sign-in survives reloads (changes the spec's "tokens in memory"):** tokens live in localStorage so a reload, a new tab or the next day keeps people signed in. Safeguards: strict CSP (only our own scripts), Cognito refresh-token rotation with a 60 s grace period, refresh tokens valid 90 days from the last code sign-in, access tokens valid 1 hour and renewed on demand under a cross-tab lock, "Sign out" revokes the refresh token and ends the Cognito session, signing out in one tab signs out all tabs. Revisit (move to an HttpOnly-cookie session through the API) if the app ever loads third-party scripts.

## Strength metrics

Strength is several different numbers and they are never mixed: `city_power` (overall power) and `foundry_strength` (the Foundry comparison score, which Hermes calls `combat_power`). Further kinds (SvS, rally) are added to the metric registry in `api/src/domain/measurements.ts` as they appear. Event-level matchmaking power belongs to the event, not to a player.

## Open follow-ups from Milestone 0

- [ ] Spec: local stack uses DynamoDB Local (not LocalStack); SQS/S3 emulators when the outbox and evidence arrive
- [ ] Spec: report sort keys are `REPORT#<ulid>`; ordering by effective date happens in the domain
- [ ] Web: move to an OpenAPI-generated API client once P9.4 exists
- [ ] TypeScript 7: switch once typescript-eslint supports it (it allows `<6.1` today). CI already type-checks with 7 (`npm run typecheck:ts7`), so the switch is a version bump
