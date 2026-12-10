# Security Summary

**Reviewed Files**: 11
**Issues Resolved**: 12

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Privilege Escalation (Plus & Featured Flags) | `supabase/giglet-supabase-complete.sql` | 661, 908 | Users could overwrite `profiles.app_state->'plus'` via profile updates and self-mark newly inserted gigs as `featured = true`. | Medium | Fixed | `profile_guard()` now preserves `old.app_state->'plus'` for non-admins, and `gig_guard()` forces `new.featured := false` on non-admin inserts. |
| Application Status, Deadline & Fee-Waiver Tampering | `supabase/giglet-supabase-complete.sql` | 981, 1057, 1060, 1266 | Clients could apply past `application_deadline`, set `Waitlisted` unconditionally, or modify `fee_waived`, `dispute_status`, and `schedule_change_status` directly on `applications`. | High | Fixed | `app_insert_guard()` checks `application_deadline >= current_date`, validates `'Waitlisted'` only via capacity rules, and forces `fee_waived := false`; `app_guard()` locks protected audit/billing/schedule-change columns to trusted RPCs and admins. |
| Wildcard Pattern Enumeration & Unvalidated Worker Replacement | `supabase/giglet-supabase-complete.sql` | 1826, 2385, 2433 | `submit_verification()` allowed `..` / `//` storage paths, `lookup_support_ticket()` matched raw `ilike` wildcards without length bounds, and `replace_unavailable_worker()` could assign an ineligible worker past capacity or overlaps. | Medium | Fixed | Added path-traversal checks in `submit_verification()`, minimum 4-character escaped lookup in `lookup_support_ticket()`, and full worker-limit, schedule-bounds, overlap, and 30-minute capacity validation inside `replace_unavailable_worker()`. |
| Overly Broad CORS Origin Wildcards | `functions/_cors.js` | 13 | Any arbitrary third-party `.pages.dev` or `.run.app` origin was granted trusted CORS headers. | Medium | Fixed | Restricted trusted origin matching in `isTrustedGigletOrigin()` to explicit allowlisted domains and `*.giglet-2.pages.dev`, `*.gigletph.web.app`, and `*.giglet.site`. |
| PayMongo Redirect Parameter Spoofing & Underpayment | `functions/api/payout-checkout.js`, `server.js`, `js/logic.js`, `js/app.js` | 130, 707, 3975, 13413 | Return URL query parameters (`gigs`, `ref`, `paid`) could be crafted or replayed, and checkout session ownership/kind/amount were not centrally verified against expected totals. | High | Fixed | Removed untrusted query params from `successUrl`, enforced `verifyPayMongoCheckoutSessionResult()` (`uid`, `kind`, `paid` status, and `amountPhp >= expectedAmountPhp`), and enforced single-use redeemed session tracking on settlement completion. |
| Cloudflare Pages Payout Overcharging Parity Gap | `functions/api/payout-checkout.js` | 1, 95 | The Cloudflare Pages checkout handler used `calculatePay(gig)` instead of `calculateApplicationPay(app, gig)`, ignoring split-shift and partial hours. | High | Fixed | Switched to `calculateApplicationPay(appRow, gigRow)` after fetching `availability`, `avail_start`, `avail_end`, `assigned_start`, `assigned_end`, and `actual_hours`, and updated `fee_settlement` to respect `fee_waived`. |
| Active SVG Data-URL Injection | `js/app.js`, `js/logic.js` | 10052, 4015 | `safeAvatarUrl()` accepted base64 `data:image/svg+xml` strings without inspecting decoded XML content for embedded scripts or event handlers. | Medium | Fixed | Added `isSafeSvgBase64Payload()` to require an `<svg>` root and reject `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, and inline event/script URI handlers. |
| Missing Server Shift Validation on Cloudflare Pages | `functions/api/shift-coverage.js`, `functions/api/shift-coverage/[gigId].js`, `functions/api/shift-validate.js` | 1 | Shift coverage timelines and booking validation routes existed only on the Express server, leaving Cloudflare Pages without server-side validation parity. | Medium | Fixed | Added matching Cloudflare Pages Functions using shared `hydrateGigStaffingForCalc`, `buildShiftCoverageTimeline`, and `validateStudentShiftSelection` logic with bearer-token verification for `/api/shift-validate`. |
| Gig Deletion Integrity, Row Locking & Clock/Consent Bypass | `supabase/giglet-supabase-complete.sql`, `js/logic.js`, `js/app.js` | 907, 987, 1306, 2567 | Gig removal could fail silently on FK constraints or allow deleting gigs with completed/paid work; concurrent worker approvals lacked `FOR UPDATE` locks; check-in timestamps, early completion, and revoked consent docs were insufficiently enforced at DB trigger level. | High | Fixed | Added transactional `remove_gig()` RPC with `ON DELETE CASCADE`/`SET NULL` FK repair and sealed-record guard, added `FOR UPDATE` row locks, enforced `Asia/Manila` server timestamps, 15-min early completion guard, non-revoked 3-doc minor consent, immutable `Completed` rows, same-gig duplicate phone block, and 30-min physical travel buffer. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.js`, `functions/api/payout-checkout.js`, `functions/api/gigi.js` | Private keys (`PAYMONGO_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) are read only from server environment bindings and never shipped to browser code. |
| Authenticated Shift & Payment Mutations | `server.js`, `functions/api/payout-checkout.js`, `functions/api/shift-validate.js` | Bearer JWT tokens are validated via Supabase `/auth/v1/user` before creating checkout sessions, verifying payments, or running student shift validation. |
| Smart Shift Coverage Privacy | `functions/api/shift-coverage/[gigId].js`, `js/logic.js` | Public shift coverage responses pass through `sanitizeCoverageForPublic()`, stripping applicant IDs, names, and private notes before leaving the server. |
| Database Row-Level Security | `supabase/giglet-supabase-complete.sql` | Triggers and RLS policies isolate student consent docs, private messages, and employer fee flags; updated SQL must be applied in the Supabase SQL Editor (`Needs Follow-Up` for live production DB). |

## PoC Verification

### 1. PayMongo Checkout Spoofing, Kind Replay & Underpayment Bypass
#### Summary
| Field | Value |
|---|---|
| Issue Type | Payment Integrity & Redirect Tampering |
| Impact | High |
| Affected File | `js/logic.js:3975`, `server.js:707`, `functions/api/payout-checkout.js:130`, `js/app.js:13413` |
| Test Scenario | Returning to `/?fee_paid=1&gigs=99&ref=FAKE&session_id=<cs_other_user>` or replaying a ₱20 `fee_settlement` session on a ₱350 `payout` return. |

#### How It Was Fixed
Server verification (`verifyPayMongoCheckoutSessionResult`) validates non-empty `metadata.uid === user.id`, exact `metadata.kind` match, PayMongo `paid` payment status, and `amountPhp >= expectedAmountPhp`. Client settlement handling ignores URL `gigs`/`ref` parameters and tracks redeemed PayMongo session IDs.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Tampered return URL triggers client boot handler at `js/app.js:13413` | Client ignores query `gigs`/`ref` and calls `/api/payout-checkout` `verify_session` with `expectedKind`. |
| 2 | Backend fetches PayMongo Checkout Session and calls `verifyPayMongoCheckoutSessionResult(attrs, user.id, expectedKind)` at `functions/api/payout-checkout.js:130` (`server.js:707`) | Metadata `uid` mismatch returns HTTP `403`; `kind` mismatch or underpayment returns HTTP `400`. |
| 3 | Valid settlement returns server-verified `gigsCount`, `amountPhp`, and `referenceNumber` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither URL parameter tampering nor cross-user/cross-kind session replay can forge fee settlements or payout confirmations.

### 2. SVG Avatar Data-URL XSS Payload
#### Summary
| Field | Value |
|---|---|
| Issue Type | Active Script Injection via Data URI |
| Impact | Medium |
| Affected File | `js/app.js:10052`, `js/logic.js:4015` |
| Test Scenario | Profile `avatar_url` set to `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxzY3JpcHQ+YWxlcnQoMSk8L3NjcmlwdD48L3N2Zz4=` (`<svg><script>alert(1)</script></svg>`). |

#### How It Was Fixed
`safeAvatarUrl()` now delegates `data:image/svg+xml;base64,...` strings to `isSafeSvgBase64Payload()`, which decodes and enforces a clean `<svg>` root while rejecting executable tags and attributes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `safeAvatarUrl(url)` in `js/app.js:10052` receives base64 SVG data URI | Calls `isSafeSvgBase64Payload(s)`. |
| 2 | `isSafeSvgBase64Payload()` at `js/logic.js:4026-4027` decodes UTF-8 markup and scans against `<script>`, `<foreignObject>`, `<iframe>`, and `on*=`/`javascript:` patterns | Payload fails validation and returns `false`. |
| 3 | `safeAvatarUrl()` returns `""`, rendering safe frog initials fallback | **Handled Safely** |

#### Conclusion
**Fix Verified** - Custom SVG avatars remain functional while active script or HTML payloads in `avatar_url` are blocked.

### 3. Untrusted Third-Party CORS Origin Reflection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Permissive Cross-Origin Resource Sharing |
| Impact | Medium |
| Affected File | `functions/_cors.js:13` |
| Test Scenario | Preflight or API request sent with `Origin: https://attacker.pages.dev` or `Origin: https://evil-service.run.app`. |

#### How It Was Fixed
Removed wildcard suffix checks for generic `.pages.dev` and `.run.app` domains in `isTrustedGigletOrigin()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters Cloudflare middleware / handler and calls `buildCorsHeaders(request)` at `functions/_cors.js:31` | Extracts `Origin` header. |
| 2 | `isTrustedGigletOrigin()` checks `ALLOWED_EXACT_ORIGINS` and only `*.giglet-2.pages.dev`, `*.gigletph.web.app`, `*.giglet.site` | Returns `false` for `attacker.pages.dev` and `evil-service.run.app`. |
| 3 | Response omits `Access-Control-Allow-Origin` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unrelated third-party deployments on shared PaaS domains can no longer read authenticated API responses cross-origin.

### 4. Client-Side Fee-Waiver & Plus-Tier Tampering in Database Triggers
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Field-Level Write Authorization in Triggers |
| Impact | High |
| Affected File | `supabase/giglet-supabase-complete.sql:661,908,1060,1266,2433` |
| Test Scenario | Authenticated employer issues a direct PostgREST `PATCH` on `applications` setting `fee_waived = true`, or a user patches `profiles.app_state = '{"plus": {"active": true}}'`. |

#### How It Was Fixed
Trigger functions `profile_guard()`, `gig_guard()`, `app_insert_guard()`, and `app_guard()` reject or revert privileged field mutations when `current_setting('giglet.trusted_rpc', true)` is not `'1'` and `is_admin()` is false.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct Supabase REST `PATCH` hits `applications` / `profiles` table trigger | Executes `app_guard()` / `profile_guard()`. |
| 2 | Non-admin trigger path evaluates `new.fee_waived is distinct from old.fee_waived` (`supabase/giglet-supabase-complete.sql:1266`) or strips `plus` (`supabase/giglet-supabase-complete.sql:661`) | Raises exception for `fee_waived` / reverts `plus` key. |
| 3 | Privileged mutation aborted | **Handled Safely** |

#### Conclusion
**Fix Verified** - Users cannot self-waive platform fees, bypass deadlines, or self-grant Plus/featured privileges outside trusted RPCs (pending deployment of `supabase/giglet-supabase-complete.sql` to production Supabase).

### 5. Concurrent Over-Hiring, Early Completion & Sealed Record Deletion
#### Summary
| Field | Value |
|---|---|
| Issue Type | Transactional Concurrency, Clock Trust & Deletion Integrity |
| Impact | High |
| Affected File | `supabase/giglet-supabase-complete.sql:987,1306,2567,2793`, `js/logic.js:1963,3667` |
| Test Scenario | Two simultaneous `Accept` actions racing past `total_worker_limit`, deleting a gig with paid/completed worker records, or marking an unworked shift `Completed` hours before shift end. |

#### How It Was Fixed
`remove_gig()` verifies owner/admin authorization, blocks deleting gigs containing checked-in/completed/paid records (for non-admins), and cleans child rows atomically. `app_guard()` and `accept_application_with_coverage()` lock parent `gigs` and `profiles` rows (`FOR UPDATE`), verify non-revoked 3-doc minor consent, enforce a 30-minute physical travel buffer, set `Asia/Manila` server check-in timestamps, block `Completed` more than 15 minutes before shift end without an attendance note, and lock `Completed` rows against tampering.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Concurrent approval calls `accept_application_with_coverage()` or updates `applications` | `SELECT ... FOR UPDATE` serializes slot counting against `total_worker_limit`. |
| 2 | Employer clicks `Remove Gig` (`js/app.js` -> `sb.rpc("remove_gig")`) | `remove_gig()` (`supabase/giglet-supabase-complete.sql:2567`) checks for checked-in/completed/paid rows before deleting child records and parent gig. |
| 3 | Employer marks shift `Completed` early without check-in/note | Rejected by both `canEmployerMarkCompleted()` (`js/logic.js:1963`) and `app_guard()` (`supabase/giglet-supabase-complete.sql:1306`). |

#### Conclusion
**Fix Verified** - Gig deletions, concurrent hires, travel buffers, attendance timestamps, and completion records are protected end-to-end (pending SQL deployment to Supabase).

