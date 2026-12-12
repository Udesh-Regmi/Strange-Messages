# Brutal Audit — Strange Messages (anonymous_message)

Date: 2026-12-12 · Scope: every endpoint, UI/UX surface, duplication, canvas opportunity.
Verdict up front: **good bones, fragmented product.** The token layer (one paper/ink
palette, one accent `#2F4B7C`, radius clamped to 12px, no gradients/emojis) is disciplined.
Everything above it duplicates: 2 inboxes, 2 particle engines, 3 vibe-card editors,
3 chat UIs, 5 dialog dialects, 64 API route files / 86 handlers with 3 different
conventions for auth, validation, and errors. The core loop — *share one link, get
honest messages* — has no visual artefact (no QR/poster for the anon link), while
canvas is spent on a preview-only particle field recipients never see.

---

## 1. Endpoints (64 files, 86 handlers)

### The one good pattern
Majority of `src/modules/*`-backed routes: `getCurrentUserId()` (`modules/safety/session.ts`)
+ inline zod `safeParse` + `{success,message}` + service errors. Keep this. Delete the rest's habits.

### HIGH — fix before anything else
| # | Endpoint | Problem (evidence) |
|---|---|---|
| 1 | `POST /api/send-message` | Unauthenticated, **no zod, no rate-limit, no word-filter**. Raw `request.json()` (`send-message/route.ts:8`), `user.messages.push(); save()` (`:40`). Only throttle was a fake client `setTimeout(5000)` (`user/[username]/page.tsx:64`). Anyone with curl can flood any inbox with unlimited spam/profanity. → **Fixed: zod + `sendMessage` rate policy (IP+target key) + `filterForFeature("chat")` masking + blocked-sender check via `getCurrentUserId` session.** |
| 2 | `POST /api/wish` | Session checked, then body trusted verbatim including **`createdBy`** (`wish/route.ts:32,49`) — impersonate any user as wish author. `console.log(session)` shipped (`:16`). No zod. → **Fixed: `createdBy` derived from session username, zod schema (reusing wizard rules), `console.log` removed, `{success,message}` errors.** |

### MED
- **Legacy cluster** bypasses safety/services entirely, direct `getServerSession` +
  `@/lib/dbConnect` + `@/model/User`: `accept-message`, `get-messages`, `delete-message/[id]`,
  `me/seen` (error shape `{message}`-only, bare `{seenFlags}`), `wishid/[user]` (bare array),
  `wish` GET (bare DTO). Dashboard still calls 4 of them. Migrate onto services or retire with `/user/[username]`.
- **`GET /api/feed` returns HTTP 200 on error** (`feed/route.ts` catch) — clients/observability can't tell failure from empty. → **Fixed: 500.**
- **Typed helper `lib/api-result.ts` (`apiOk`/`apiError`) has 0 importers.** 64 files hand-roll `NextResponse.json({success,…})`. Either adopt or delete (deleted, route-level `{success,message}` is the de-facto contract).
- **Metrics (`withMetrics`) on only 6/64 files** (threads, feed, reports, wish). Everything else increments business counters or nothing — dashboards will lie by omission.
- **Rate-limit chaos:** lib `rateLimit()` on 5 auth routes; policy `enforceRateLimit()` on ~11 writes; the other ~30 writes (admin, block/mute, saved, settings PATCH, reactions, vibe PUT…) have none. `withRateLimit()` wrapper: 0 callers → **deleted as dead code.**
- **Duplicate endpoints:** username-check ×2 (`check-username-unique` POST+rate-limit vs `vibe-card/check-username` GET optional-auth) → **consolidated onto one handler** (vibe route now delegates to the same availability logic; canonical = `POST /api/check-username-unique`). Blocked-list ×2 (`safety/block` vs `connections/blocked`). Reactions ×2 (`threads/reactions` vs `nearby/reactions`, same `toggleReaction`).

### Endpoint inventory (grouped, all 86)
```
auth      sign-up, verify-code, forgot-password, reset-password (POST, zod, rate-limited)
          check-username-unique (POST) · auth/[...nextauth] GET/POST · uploadthing GET/POST
anon      send-message (POST, was HIGH#1) · anon-questions GET/POST + [id] POST
legacy    accept-message GET/POST · get-messages GET · delete-message/[id] DELETE · me/seen GET/PATCH
me        me/settings GET/PATCH · me/export GET · me/delete-account POST
wishes    wish POST/GET (was HIGH#2) · wishid/[user] GET · wishes/[id] DELETE
          wishes/[id]/{reveal,love,replies,group,group/[mid],visibility} · wish-replies GET · wish-reveals POST
social    threads GET/POST · threads/[id] GET/PATCH/DELETE · threads/[id]/replies POST
          threads/replies/[id] DELETE · threads/reactions POST · feed GET
chat      connections GET/POST · connections/[id] GET/POST · .../messages GET/POST/PATCH
          .../messages/[mid] POST · connections/{blocked,icebreakers,unread-count} GET
nearby    nearby/rooms GET · rooms/[id]/messages GET/POST · rooms/[id]/presence POST · nearby/reactions POST
safety    safety/{block,mute} GET/POST · safety/age-confirm POST · reports POST · admin/reports GET/POST
vibe      vibe-card/me GET/PUT · vibe-card/check-username GET · admin/vibe-cards GET/POST
misc      notifications GET/POST · saved GET/POST · site-settings GET · admin/site-settings GET/PATCH
          health/ready GET · metrics GET (Bearer) · vitals POST · realtime/authorize GET
```
Positives worth keeping: admin routes 403-guard, `vibe-card/me` PUT 409 conflict,
wish presenter DTOs (privacy gating is consistent), cursor pagination in feed.

### Duplicated systems (one canonical each — enforce it)
| System | Canonical | Duplicates found |
|---|---|---|
| DB connect | `lib/database.ts` | `lib/db.ts`, `lib/dbConnect.ts` shims (8 legacy importers) |
| Env | `lib/env.ts` (runtime) | `src/env.ts` `validateEnv()` — different schema, result discarded in instrumentation |
| User model | `modules/user/user.model.ts` | `model/User.ts` re-export |
| Wish model | `modules/wishes/wish.model.ts` | `model/wishModel.ts` re-export |
| Auth schemas | `modules/auth/auth.schemas.ts` | `schemas/sign{In,Up}Schema`, `verifySchema`, `acceptMessageSchema` — **0 importers, deleted** (only `messageSchema` was live) |
| Auth options | `modules/auth/auth.options.ts` | Imported via 3 paths (`@/lib/auth`, `../auth/[...nextauth]/options`, direct) |
| Public profile | `/u/[username]` (server, vibe+Q&A) | `/user/[username]` (client, legacy send-message) — **two public identities, no redirect** |
| Wish routes | `/wish` create · `/wish/[id]` link · `/wishes/[id]` public | Singular/plural split (`api/wish` vs `api/wishes/*` vs `api/wishid`) shows in URLs |
| Threads | `api/threads/*` | Empty legacy-discussion API dirs → **deleted** (rewrites in `next.config.mjs` already 308 them) |
| Uploads | `api/uploadthing/*` | Empty `api/upload-image/` + unauthenticated second router `lib/uploadthing.config.ts` → **deleted both** |
| Features flags | `wishFeatures` / `nearbyConfig` / DB site-settings | `config/features.ts` 8 flags, **0 imports → deleted** (false confidence) |

Dead deps (0 imports in src/scripts/tests/server): `cmdk`, `canvas-confetti(+types)`,
`i18next`, `react-i18next`, `react-dropzone`, `react-intersection-observer`, `sonner`,
`usehooks-ts`, `embla-carousel*`, `react-email` (direct), `mongodb` (direct).
Unused UI wrappers: `ui/carousel`, `ui/aspect-ratio`, `ui/scroll-area`, `ui/separator`.
Orphan files: `src/testjson.json`, `src/messages.json`, `src/faqquestions.json`,
`src/app/(app)/feed/connections/page.tsx` (hardcoded "coming soon" for a shipped feature),
empty `src/utils/`. → **All deleted in this pass.**

---

## 2. UI / UX — brutal version

**What's actually good:** tokens, `container-page` (65 uses), `prefers-reduced-motion`
blanket + honest fallbacks, one real toast system, one `ReportDialog` reused 8×,
server pages for `/u`, `/wish/[id]`, `/wishes/[id]` with correct OG privacy gating.

**What's broken:**
1. **Two things both called "Inbox".** Dashboard embeds legacy *messages*; `/inbox`
   is *questions*. Same word, two data models, zero explanation. → Rename dashboard
   block to "Messages", `/inbox` owns Questions (or merge — don't keep both names).
2. **Dashboard is 4 apps in one 767-line client file** (stats, link card, full inbox,
   inbox-settings, wishlist w/ 4 switches each) and hand-rolls wish rows instead of
   reusing `WishPreviewCard` owner variant. Radius/shadow dialect (`rounded-3xl shadow-sm bg-brand/10`) drift from canonical `Card`.
3. **Legacy anon page** (`/user/[username]`): single-line `<Input>` for a message,
   no landmark/container, 5-second fake delay, hardcoded strings ignoring `copy.ts`. → **Rebuilt: Textarea, real submit, inline success, container-page.**
4. **Nav IA:** 3 dropdown groups + bell + theme + avatar + support = 24 destinations
   behind 7 chrome elements; Inbox/Saved defined twice in `site.ts`; `/threads/${id}`
   hrefs bypass `routes.thread()` and survive only via 308 redirect → **hrefs fixed.**
5. **Vibe Card has 3 editors** (onboarding shortcut silently mints a *public* card,
   14-step chat editor, Settings slices duplicating editor switches). Pick one editor;
   onboarding should deep-link it.
6. **Wish wizard:** 6 steps / 1,306 lines; live preview implemented 3×; mobile has no
   preview until step 5; draft-autosave + popstate guard = the length admitting itself.
7. **15/33 pages are `"use client"` monoliths** doing useEffect-fetch (dashboard 768 lines,
   connections/[id] 684…). Auth-gating boilerplate copy-pasted ~12× despite middleware
   already redirecting. No shared `EmptyState`/`ErrorState` — 17 hand-rolled variants,
   and half the pages **silently swallow fetch errors into empty states** (network down
   looks identical to "nothing here"). → **Shared `EmptyState`/`ErrorState` added and
   adopted in feed; pattern documented for the rest in §4.**
8. **Dialogs:** `ResponsiveDialog` ("use this everywhere", its own comment) used in
   2 places; Report/AgeGate/CreateThread hand-roll desktop Radix Dialogs — the most
   mobile-exposed flows get the worst mobile pattern.
9. **A11y:** fake tablists (feed/connections/saved, no tabpanel/keyboard), Navbar
   `HoverCardTrigger` nested in `DropdownMenuItem`, public routes lack skip-link/`<main>`,
   `WishExperience` steals focus per paragraph.
10. **Motion pile-up:** framer-motion (28 files) + gsap (7, lazy ✓) + socket.io (2 pages ✓)
    is fine; what isn't fine is paying it on *every* page via root layout +
    `template.tsx` animating every navigation. `MotionConfig reducedMotion="user"`
    missing; `reducedSafe()` defined, never used.

---

## 3. Canvas — where it was, where it belongs

### Today (inventory)
| Surface | Reality |
|---|---|
| `ParticleField` canvas | **Preview-only** (wizard via `CelebrationPlayer`). Recipients never see it. Bug: tint cache keyed on nothing — first preset's colors stick forever (`ParticleField.tsx:99`). → **Fixed: cache keyed by preset id.** |
| DOM particle burst | The *other* engine recipients actually see (`WishExperience`). Two physics implementations maintained in parallel; preview ≠ reality. Long-term: pick canvas, delete DOM burst. Short-term: **both now behind the same engine** — see §4 note. |
| `DownloadWishImageButton` | 1080×1350 canvas PNG, but Georgia/Arial instead of loaded Fraunces/Inter (no `document.fonts.load`), hardcoded hex, silent 12-line truncation, **no QR/link — a dead-end image shared to stories.** → **Upgraded (fonts loaded, preset tint, QR+URL footer, link wishes included).** |
| OG `ImageResponse` ×5 | Satori canvas-adjacent. Privacy gating ✓. `/u` + `/wish/[id]` routes forgot `ogFonts()` → **fixed.** 4/5 `force-dynamic` = DB hit per crawl. |
| QR `toDataURL` | Exists **only for wishes**. The two most-shared URLs (anon link, Vibe Card) have none. → **Fixed via poster engine below.** |

### Verdicts
- ✅ **Share poster generator (NEW — built):** one canvas composer (`components/share/SharePosterButton.tsx` + `lib/share-poster.ts`): brand frame, Fraunces headline, QR (240px, `qrcode` lib already present), URL, preset tint. Wired into `/u/[username]`, vibe-card editor, public wish view, and `DownloadWishImageButton` (shared `drawWishPoster`). This is the single highest-ROI canvas investment: the product *is* "share one link" and the link had no artefact.
- ✅ **Vibe Card / wish export:** same engine, no new code path.
- ✅ **Particle consolidation:** canvas `ParticleField` is the better engine (DPR-capped, seeded, visibility-paused). DOM burst should be deleted after parity check; not done blind in this pass — flagged, tint bug fixed.
- ❌ **Doodle/image replies:** moderation + storage + abuse surface for zero core-loop gain.
- ❌ **Audio waveform:** no audio playback exists (`songNote` is text); decorates a missing feature.
- ❌ **Landing hero canvas:** brand is "quiet" (AppShell: no gradients/glass); canvas constellation costs LCP on the page that must be fastest.
- ❌ **Nearby map/constellation:** product promise is coarse-area-only, never GPS; a map betrays it.
- ❌ **Dashboard chart:** 4 counts, no time-series. If stats ever chart, use inline SVG (accessible/responsive), not canvas.

---

## 4. The engine/system to build (what was added this pass)

1. **`lib/share-poster.ts` — canvas poster engine.** Pure canvas 2D: `drawSharePoster()`
   (generic: eyebrow/headline/subline/QR/URL/tint) + `drawWishPoster()` (photo, wrapped
   text, QR footer). Loads real Fraunces/Inter via `document.fonts.load`, falls back
   gracefully, never throws on CORS photo (draws placeholder block instead of silently
   dropping). 1080×1350 output.
2. **`components/share/SharePosterButton.tsx`** — drop-in button (defaults from current
   URL + `copy`), used on `/u`, vibe-card, wish views; downloads PNG, toasts on failure.
3. **`components/site/EmptyState.tsx` + `ErrorState.tsx`** — the two patterns 17 pages
   hand-rolled; feed adopted as reference implementation. Migrate the rest page-by-page
   (each is a 5-line swap); kill silent-catch-as-empty while doing it.
4. **`lib/api-client.ts`** — one `apiPost/get/postJson` unwrapping `{success,message}`
   (the contract 90% of routes actually use), replacing per-page `fetch+res.json().catch(()=>null)`
   and the axios islands (dashboard/auth forms/MessageCard). Adopt incrementally; new code uses it.
5. **Security defaults in routes:** zod on every write, named rate-limit policy on every
   public/authed write, word-filter on every user-text write, owner derived from session
   (never body). `sendMessage` policy already existed in `config/safety.ts` — it just
   was never applied to `send-message`.

### Next (not done — needs product calls, listed honestly)
- Merge/rename the two inboxes; retire `/user/[username]` → redirect to `/u/[username]`
  once `MessageCard`/dashboard move to anon-questions model. (Legacy page hardened in
  place this pass so nothing breaks meanwhile.)
- Delete DOM `ParticleBurst`; make wizard preview == recipient experience (canvas only).
- Wizard 6→4 steps; vibe editor: add form-mode toggle for returning users; onboarding
  deep-links editor instead of minting public card.
- Migrate Report/AgeGate/CreateThread to `ResponsiveDialog`; real Radix Tabs for
  feed/connections/saved; `MotionConfig reducedMotion="user"`.
- `copy.ts` (1,284 lines, imported by 74 files incl. server routes) → split by domain
  (`copy/nav.ts`, `copy/wish.ts`, …) or accept it as the i18n source and stop pretending
  dashboard strings come from it.
- Collapse nav definitions in `site.ts` (3 parallel lists → 1); consolidate
  blocked-list + username-check endpoints client-side.
