# Security Summary

**Reviewed Files**: 15
**Issues Resolved**: 15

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
| Client-Side Fake SMS OTP & `phone_verified_at` Spoofing | `js/app.js`, `functions/api/sms-verify.js`, `server.js`, `supabase/giglet-supabase-complete.sql` | 13819, 1, 355, 742 | Phone verification generated a deterministic OTP in browser memory without sending an SMS, and clients could patch `profiles.app_state.phone_verified_at` directly. | High | Fixed | Replaced fake client OTP with `/api/sms-verify` HMAC-SHA256 challenge tokens, real SMS delivery (Semaphore, Twilio, TextBee), rate limiting, and `profile_guard()` protection that strips `phone_verified_at` from direct client updates and clears it on phone change. |
| Auth Email Rate Limits, Relay Parsing & Unscoped Member Notices | `functions/api/auth-email.js`, `functions/api/notify.js`, `js/logic.js`, `js/app.js` | 1, 1, 4817, 5494 | Supabase built-in auth emails hit `429` rate limits, `MAIL_FROM` without display names broke Brevo JSON payloads, and non-admin users lacked scoped transactional email notifications (`support_ack`, `app_status`, `payout_notice`, `escrow_notice`). | Medium | Fixed | Added `/api/auth-email` using Supabase Admin `generate_link` + Brevo/Resend with trusted redirect allowlisting, IP/email rate limiting, and non-enumerating responses; upgraded `/api/notify` with `parseMailFrom()`, Resend fallback, and bearer-verified ownership checks for member transactional notices. |
| UTC Deadline Skew & Chat Notification Link Mismatch | `supabase/giglet-supabase-complete.sql` | 1100, 1757 | `app_insert_guard()` compared `application_deadline` against UTC `current_date`, rejecting PH applications early, while `notify_msg()` stored `link = 'chat'` with `'info'` kind instead of deep-linkable chat keys. | Medium | Fixed | Switched `app_insert_guard()` to `(now() at time zone 'Asia/Manila')::date` and updated `notify_msg()` to emit `kind = 'msg'` with `'chat:' || new.gig_id || '|' || new.student_id`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.js`, `functions/api/payout-checkout.js`, `functions/api/gigi.js`, `functions/api/auth-email.js`, `functions/api/sms-verify.js` | Private keys (`PAYMONGO_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `BREVO_API_KEY`, `RESEND_API_KEY`, `SMS_OTP_SECRET`, `SEMAPHORE_API_KEY`/`TWILIO_*`/`TEXTBEE_*`) are read only from server environment bindings and never shipped to browser code. |
| Authenticated Shift, SMS & Payment Mutations | `server.js`, `functions/api/payout-checkout.js`, `functions/api/shift-validate.js`, `functions/api/sms-verify.js`, `functions/api/notify.js` | Bearer JWT tokens are validated via Supabase `/auth/v1/user` before creating checkout sessions, verifying payments, issuing/checking SMS OTP challenges, sending scoped transactional emails, or running student shift validation. |
| Smart Shift Coverage Privacy | `functions/api/shift-coverage/[gigId].js`, `js/logic.js` | Public shift coverage responses pass through `sanitizeCoverageForPublic()`, stripping applicant IDs, names, and private notes before leaving the server. |
| Database Row-Level Security | `supabase/giglet-supabase-complete.sql` | Triggers and RLS policies isolate student consent docs, private messages, `phone_verified_at`, and employer fee flags; updated SQL must be applied in the Supabase SQL Editor (`Needs Follow-Up` for live production DB). |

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

### 6. Client-Side Fake SMS OTP & `phone_verified_at` Spoofing
#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Verification Flow & Profile Flag Spoofing |
| Impact | High |
| Affected File | `functions/api/sms-verify.js`, `server.js:355-376`, `js/app.js:13819-13935`, `supabase/giglet-supabase-complete.sql:742-781` |
| Test Scenario | User requests mobile OTP without server SMS delivery or issues a direct PostgREST `PATCH` setting `profiles.app_state.phone_verified_at` to a forged timestamp. |

#### How It Was Fixed
`/api/sms-verify` enforces authenticated bearer verification, normalizes PH mobile numbers via `normalizePhMobileE164()`, dispatches a real 6-digit SMS via Semaphore/Twilio/TextBee, issues an HMAC-SHA256 signed challenge token (`SMS_OTP_SECRET`), enforces strict cooldown/attempt limits, and writes `phone_verified_at` solely via `SUPABASE_SERVICE_ROLE_KEY`. Meanwhile `profile_guard()` strips client-supplied `phone_verified_at` and resets it whenever `profiles.phone` changes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client clicks Send OTP (`js/app.js:13843`) | Sends Bearer token + phone to `/api/sms-verify` (`action: "send"`). |
| 2 | Server validates SMS gateway + `SMS_OTP_SECRET`, dispatches SMS, returns signed HMAC token (`functions/api/sms-verify.js`) | Plaintext OTP is never returned to browser or DOM. |
| 3 | User submits 6-digit code (`js/app.js:13902`) or attempts direct REST `PATCH` on `phone_verified_at` (`supabase/giglet-supabase-complete.sql:742`) | Valid OTP verifies HMAC + sets timestamp server-side; direct `PATCH` is stripped by `profile_guard()`. |

#### Conclusion
**Fix Verified** - Mobile verification requires real SMS delivery and cryptographic OTP verification without client trust.

### 7. Authentication & Transactional Email Recovery (`429` Bypass & Relay Hardening)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Rate-Limited Auth Mailer, Header Parsing Bug & Scoped Notification Relay |
| Impact | Medium |
| Affected File | `functions/api/auth-email.js`, `functions/api/notify.js`, `js/logic.js:4817`, `js/app.js:5494` |
| Test Scenario | Signups/resends hitting Supabase `429: email rate limit exceeded`, `MAIL_FROM="noreply@giglet.site"` missing display name in Brevo JSON, or unauthenticated abuse of `/api/notify`. |

#### How It Was Fixed
`/api/auth-email` generates single-use Supabase Admin links (`signup_confirm`, `resend_confirm`, `reset_password`) validated against trusted Giglet redirect URLs and sends branded HTML emails via Brevo with automatic Resend fallback—returning non-enumerating success responses and zero verification links in JSON. `parseMailFrom()` cleanly formats `MAIL_FROM` with or without display names, and `/api/notify` restricts non-admin callers to ownership-verified transactional notices (`support_ack`, `app_status`, `payout_notice`, `escrow_notice`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Auth hits rate limit or user clicks Resend / Reset (`js/app.js:5494`) | Calls `/api/auth-email` with origin-validated redirect URI. |
| 2 | `/api/auth-email` invokes `/auth/v1/admin/generate_link` with `SUPABASE_SERVICE_ROLE_KEY`, parses `MAIL_FROM` via `parseMailFrom()` (`js/logic.js:4817`), and dispatches via Brevo or Resend | Bypasses Supabase shared SMTP `429` limits without exposing `action_link` to callers. |
| 3 | Member action triggers `/api/notify` | Bearer JWT + Supabase row ownership check guarantees only legitimate participants trigger notices. |

#### Conclusion
**Fix Verified** - Account verification, password resets, and member payout/escrow/support notifications send reliably without exposing open relay or enumeration vectors.

### 8. UTC Timezone Skew & Broken Chat Notification Deep-Links in SQL Triggers
#### Summary
| Field | Value |
|---|---|
| Issue Type | Logic / Timezone & Deep-Link Defect |
| Impact | Medium |
| Affected File | `supabase/giglet-supabase-complete.sql:1100,1757` |
| Test Scenario | Student in Manila applies on the deadline date after 00:00 PHT (16:00 UTC previous/next boundary) or receives a chat notification whose link fails to open the thread. |

#### How It Was Fixed
Updated `app_insert_guard()` (`supabase/giglet-supabase-complete.sql:1100`) to evaluate `application_deadline` against `(now() at time zone 'Asia/Manila')::date` and updated `notify_msg()` (`supabase/giglet-supabase-complete.sql:1757`) to insert `kind = 'msg'` and `link = 'chat:' || new.gig_id::text || '|' || new.student_id::text`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Student inserts row into `applications` on deadline date in `Asia/Manila` | `app_insert_guard()` compares `application_deadline` against PHT local date. |
| 2 | User sends a message triggering `notify_msg()` | Notification row stores `kind = 'msg'` and exact `'chat:<gig_id>|<student_id>'` deep link. |

#### Conclusion
**Fix Verified** - Deadline checks align with Philippine Standard Time and chat notifications open the matching thread (pending SQL deployment to Supabase).


