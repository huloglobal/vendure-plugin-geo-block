# Changelog

All notable changes to `@huloglobal/vendure-plugin-geo-block` are documented
here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/)
and this project adheres to [semantic versioning](https://semver.org/spec/v2.0.0.html).

## [0.17.1] — 2026-12-14

### Changed
- Needs `@huloglobal/vendure-licence-sdk` 0.16.1 or later (MySQL 8 support; ids as numbers on PostgreSQL).
- Checked on MySQL 8.4, MariaDB 12 and PostgreSQL 17: the full end-to-end suite passes on each, as a fresh install and as an upgrade from 0.17.0 and 0.14.6.

## [0.17.0] — 2026-12-04

### Changed
- Update and security notices now come from the HULO licence server and only for installs with a valid licence key or an active evaluation (the request sends the plugin name, its version and the key or evaluation token; nothing about the shop's customers). Installs without one see no update banner, and the one-click "Update now" says to use npm or yarn instead. Installing any version from npm is unaffected.
- The admin shows a security banner when the installed version is affected by a published HULO security advisory, naming the advisory and the fixed version.
- Licence notices: `LICENSE` now states plainly that the AGPL-3.0 applies to this package however it was obtained (GitHub or npm), with no separate licence for the npm build, and explains section 13 for modified versions used over a network; SPDX and copyright headers in every source file; README "Licence and source code" section.

### Added
- The admin page shows a "source code" link to this exact version on GitHub (AGPL section 13) and a support line: support is for licensed customers, quoting the licence key or order number.
- Requires @huloglobal/vendure-licence-sdk ^0.16.0.

## [0.16.1] — 2026-12-02

### Changed
- **The 14-day evaluation can no longer be reset.** It now belongs to the shop, not the machine: the
  plugin reports its `publicBaseUrl` host and the HULO licence server keeps one evaluation per site
  (localhost and private hosts are keyed on the install's public address network). A reinstall, a
  new database or a new container hostname picks up the original evaluation; once it has ended it
  stays ended. Days left come from a signed answer counted on a monotonic clock, so changing the
  system clock or blocking the licence server can't extend it. Licensed installs are unaffected.
- Requires `@huloglobal/vendure-licence-sdk` ^0.15.8.

## [0.16.0] — 2026-11-16

Improvement round. No migration; existing rules and settings behave as before.

### Changed
- **Block, closed and maintenance page redesigned** in the shared HULO e-mail/page design: a centred
  600px white card on `#f3f4f6`, the channel logo or the new `storeName` above a 3px accent bar, a 22px
  heading, the channel's message, an optional Continue button, the support e-mail and a reference footer.
  Accessible markup: one `<main>` landmark and one `<h1>` (the card was wrongly an `alertdialog`), the
  logo's alt text is the store name, visible focus rings, AA contrast for text, links and the button.
  The page's colour is the new `accentColor` (default `#155dfc`, was a fixed amber); per-reason page
  titles ("Closed", "Back soon").

### Added
- `storeName` and `accentColor` init options, also editable in the Settings tab (SuperAdmin), with a
  "Preview it" link to the block page.

### Fixed
- **`javascript:` / `data:` URLs from the plain Channel form.** The block redirect and logo custom fields
  can be edited in Vendure's own Channel form, which does not validate them; a `javascript:` redirect
  then reached the storefront helper (`window.location.replace`) and the soft-block banner link. Only
  `http(s)` URLs now leave the server (`/check`, `/site-config`, the block page), and the helper also
  refuses anything else.
- **The block page no longer echoes URL text.** `?reason=` was shown as the page reference (40 characters
  of attacker-chosen text on a store-branded page) and `?country=` accepted any 4 characters. Unknown
  reasons now show as `geo`; the country must be a two-letter code.
- **Retry-After during the install-wide maintenance window** now counts down to the window's end (it was
  always 3600 seconds unless the channel had its own window).
- **The subdivision map saved over REST is bounded** (ISO country keys, short codes, at most 250 × 200);
  it was stored unbounded and read on every `/check`.
- The page escapes single quotes as well.

### Dependencies
- devDependencies to the latest minor/patch: `@nestjs/common` ^12.5.0, `typeorm` ^0.3.31,
  `typescript` ^5.9.3, `nodemailer` ^6.10.1. Held: TypeScript 7, TypeORM 1.x and nodemailer 10 (majors;
  Vendure 3.x is on TypeORM 0.3 and the peer range `nodemailer >=6` is unchanged).

## [0.15.0] — 2026-11-13

Vendure ↔ WordPress parity wave. **Database migration required** unless you
run `synchronize: true`: two new Channel custom fields (see the README,
"Upgrading to 0.15"; the package ships `GeoBlockChannelFields1763020800000`).
Default behaviour is unchanged: every new enforcement feature is opt-in.

### Fixed
- **IPv6 CIDR allowlists now match (B4).** IPv6 entries were compared as text, so `2001:db8::/48` never
  matched anything. Addresses and ranges are now compared as bytes for IPv4 and IPv6 (IPv4-mapped forms
  included), in the channel allowlist and the maintenance allowlist. The GraphQL save now validates IPs
  too (it accepted `/0`).
- **The free tier's 5-preset limit is enforced server-side (B4).** It was UI-only: the unlicensed REST
  save, the GraphQL `geoBlockSaveChannel` and the Channel custom field all accepted the 32 premium
  presets. All three now refuse a NEW premium preset without a licence or evaluation; presets saved
  while licensed are kept, so a lapsed install can still edit its channels.
- **Lockout refusal.** Rules that would allow nobody (an empty allow-list) are saved switched off with a
  warning, on the admin page, REST and GraphQL, instead of blocking every visitor.

### Added
- **Server-side purchase enforcement** (opt-in per channel, `geoBlockEnforcePurchases`, default off,
  also for existing channels). For a visitor the rules fully block, Vendure refuses `addItemToOrder` /
  quantity increases (`OrderInterceptor`) and the move to `ArrangingPayment` (`OrderProcess`). A soft
  block stays a banner. Fails open: unknown country, Admin API, lookup errors and exceptions all allow;
  payments under way are never touched; crawlers get no purchase exemption. Free (hard block).
- **Business hours tab** in the admin (days, hours, time zone, outside action, message), saved through
  `POST /geo-block/admin/save` (`schedule`), validated server-side.
- **Per-channel maintenance window** (`geoBlockMaintenance`) with its own tab: start/end (≤ 31 days),
  extra IPs, message. The `maintenanceWindow` init option still covers every channel.
- **Local MaxMind fallback** (`maxmindDbPath`): a MaxMind-format database already on the server is read
  when no trusted CDN header gives the country. Self-contained reader (cross-checked against `mmdb-lib`
  on GeoLite2-City), re-read when the file changes, never downloaded, private addresses never looked up;
  a missing file means "unknown" (allowed).
- **Reverse-DNS verification** for Googlebot / Bingbot (`verifyBots`, or the Settings tab): reverse +
  forward-confirmed DNS with the server's resolver, cached, 2 s timeout.
- **Add my IP** (`POST /geo-block/admin/add-my-ip`).
- **Settings tab** (`GET/POST /geo-block/admin/settings`, SuperAdmin to change): init options are the
  defaults; crawler mode/custom list, `verifyBots`, support e-mail, rate limit, helper cache age and
  audit-IP hashing can be overridden (stored in `hulo_plugin_prefs`); security options shown read-only.
- **Country-source diagnostic** (`GET /geo-block/admin/diagnostic`, Settings tab): your IP, country,
  source (CDN header / MaxMind file / none), trusted-proxy state and what to fix.
- **Status codes.** The HTML block page answers 403 (geo) or 503 + `Retry-After` (business hours,
  maintenance) with `X-Robots-Tag: noindex`. `/check` keeps 200 JSON; `?status=1` opts into 403/503.
- The simulator also reports the full pipeline (hours, maintenance) and the purchase verdict.

### Changed
- **Weekly report and set-up checklist are premium** (licence or evaluation). On the free tier the
  report is not sent (send-test and preview answer 402) and `GET /geo-block/setup` returns no items;
  settings are kept and both resume with a licence. `PREMIUM_FEATURES` updated.
- The admin page marks the simulator and soft-block as premium and no longer says a soft block hides the
  checkout (it is a banner only).
- README: free tier enforces; simulator, audit log, report and checklist are premium; soft-block wording;
  MaxMind is a local-file fallback; no-card evaluation; licence AGPL-3.0-only + licence key.

## [0.14.6] — 2026-11-13

### Security
- **Admin REST routes refuse a Shop-API session on Vendure 3.8+.** Vendure 3.8 binds every session to the
  API it was created on and refuses Shop-API sessions on the Admin API (GHSA-5fpx-9m35-w745), but it does not
  check REST routes added by plugins: an administrator's storefront session still carried their admin
  permissions into the Geo Block admin REST routes (rules, IP allowlists, simulate, licence). Those routes now also require a session created on the Admin API
  (`isAdminApiSession` from the licence SDK 0.15.6, the same rule as Vendure's own AuthGuard). The admin UI
  is unaffected; administrators logged in before the 3.8 upgrade log in again once, as Vendure already
  requires. No change on Vendure 3.5 to 3.7. Covered by a new e2e test.

### Compatibility
- **Tested with Vendure 3.8.2** (NestJS 12, `@nestjs/graphql` 14, Apollo Server 5), as well as 3.5 to 3.7.
  The peer range stays `@vendure/core >=3.5.0 <4.0.0`; nothing here needs 3.8.
- Requires `@huloglobal/vendure-licence-sdk` ^0.15.6.

## [0.14.5] — 2026-11-05

### Package metadata
- The `license` field is now `AGPL-3.0-only`, matching `LICENSE`, which grants the GNU Affero
  General Public License version 3 (it said `AGPL-3.0-or-later`). Published npm builds remain under the
  separate commercial licence described in `LICENSE`. No code changes.

## [0.14.4] — 2026-11-04

### Fixed
- **PostgreSQL.** The plugin now requires licence SDK `^0.15.4`. With 0.15.3 or older on Postgres, the first weekly report was skipped (it started a week late), and pruning old block events (`POST /geo-block/admin/gc`) answered `deleted: 2` whatever it removed. MySQL and MariaDB were not affected.
- **PostgreSQL: a licence key activated in the admin is now stored.** The plugin's licence store left out the conflict column that the Postgres upsert needs, so saving a key failed. Pasting a key into the admin applied it, answered with a server error and did not store it, so the plugin was unlicensed again after a restart. A key bought from the admin, which installs itself, was not stored either. MySQL and MariaDB were not affected.

### Package metadata
- `homepage` is now the product page, https://huloglobal.com/vendure-plugins/geo-block/, instead of the GitHub repository.
- A shorter `description` that npm shows in full (npm cuts descriptions at 255 characters), and keywords for country blocking, the IP allowlist and maintenance mode.

## [0.14.3] — 2026-11-04

### Documentation
- The README now shows the plugin logo, hosted on huloglobal.com so it displays on npm and GitHub alike, linking to the product page. No code changes.

## [0.14.2] — 2026-11-03

Security and reliability review.

### Security
- **Country headers are no longer believed from any client.** `CF-IPCountry`,
  `cf-region-code`, `X-Akamai-Edgescape` and `X-Country-Code` are read only
  when the request reached Vendure through a proxy trusted by Express
  `trust proxy` (Vendure `apiOptions.trustProxy`). New option
  `trustedCountryHeaders` names exactly which headers to trust instead (set it
  to your edge's header, e.g. `['x-country-code']` behind Fastly, so a client
  cannot outrank it with its own `CF-IPCountry`; `[]` ignores them all). When
  Cloudflare reports `XX`/`T1` the country is unknown — a client-added
  `X-Country-Code` no longer fills the gap. **Behaviour change:** a host that
  sits behind a proxy without setting `trustProxy` must set it (or
  `trustedCountryHeaders`) for country rules to apply.
- `trustedIpHeaders: ['x-forwarded-for']` now takes the right-most hop that is
  not a trusted proxy, not the client-written left-most one (which let anyone
  claim an allow-listed office IP).
- **Admin routes are channel-scoped.** The REST routes (`admin/channels`,
  `admin/save`, `admin/simulate`, `admin/stats`, `admin/gc`) and the GraphQL
  `geoBlockChannels`, `geoBlockSaveChannel`, `geoBlockSimulate`,
  `geoBlockStats` checked the permission only in the request's own channel,
  then acted on whichever channel the body named — an administrator of one
  channel could read every channel's token and IP allowlist and rewrite (or
  switch off) another channel's rules. They now require the permission in the
  channel acted on, and lists show only those channels.
- `/geo-block/blocked` ignores `?msg=`: the message is the channel's own block
  message, schedule message or the default for the reason. Before, anyone
  could craft a link rendering arbitrary text under the store's logo.

### Fixed
- `/check`, `/site-config` (with a channel token), `/blocked` and the
  simulator failed with an SQL error on every host that does not itself define
  the Channel custom fields `showCompanyNumber` / `businessCompanyNumber`, so
  the storefront helper failed open and nothing was ever blocked. Those
  columns are now selected only when the host defines them (`companyData`
  stays as before where they exist).
- GraphQL `geoBlockChannels` / `geoBlockSimulate` read the JSON-stored lists
  as comma-separated text (`["GB"` / `"FR"]`), so the simulator gave wrong
  verdicts and ignored region presets; they now resolve the rules exactly as
  `/check` does.
- The save routes answered "channel not found" on SQLite although the update
  had been applied.
- E2E runs point the licence SDK at a local stub instead of the live licence
  server.

## [0.14.1] — 2026-10-28

### Changed
- Every install now gets a 14-day evaluation with all features on and no card (granted by the HULO licence server). The licence banner's buttons read **Subscribe**: during the evaluation the first charge falls on the day it ends, so there is no second free trial.

## [0.14.0] — 2026-10-11

Merchant engagement pass (licence-sdk 0.15.0).

### Added
- **Weekly report.** Every Monday at 08:00 (server time) the worker emails
  what Geo Block did last week — hard blocks, soft blocks and distinct
  addresses blocked, week-on-week — plus the next set-up step and the
  licence lifecycle notice. Sent through the host's `SMTP_*` environment
  (`nodemailer` is an optional peer dependency); off when SMTP is unset.
  Recipient: the configured `supportEmail`, else the licence customer, else
  the trial-reminder address. Settings, "Send me a test" and "Preview" live
  on the admin page (`GET/POST /geo-block/digest/settings`,
  `POST /geo-block/digest/send-test`, `GET /geo-block/digest/preview`).
  Preferences are stored in the shared `hulo_plugin_prefs` table.
- **Set-up checklist** on the admin landing page (`GET /geo-block/setup`):
  rules set on a channel, block page customised, own IP allow-listed,
  simulation run. Real checks against the channel rows; "Hide" is
  remembered in the browser until a done item comes undone.
- **Dashboard widget** "Geo Block" (Dashboard → Add widget): blocked,
  soft-blocked and unique IPs over the last 7 days, the lifecycle notice
  and a link to the page (`GET /geo-block/widget`).
- **Admin navigation**: Settings → Geo Block (`GeoBlockNavModule`, shared).
- **Usage numbers with the heartbeat.** The 30-day `requestsBlocked`,
  `requestsSoftBlocked` and `uniqueIpsBlocked` counts already sent with the
  evaluation ping now also go with the daily heartbeat after purchase, so
  renewal emails can say what the plugin did.
- `POST /geo-block/eval/remind-me` — "Email me before it ends" on the trial
  banner, proxied to the licence server; the address is kept as the report
  fallback recipient.
- `GET /geo-block/licence/status` gains `notice` (trial/key lifecycle
  sentence), `premiumFeatures` and `recentStats` (top 30-day figures).
- Hero tile "Blocked · last 7 days" above the tabs, so the headline figure
  is visible without opening Stats.

### Changed
- One update banner instead of two; "Dismiss" is remembered per version.
- Licensed banner shows "renews automatically — current key valid until
  <date>" for subscriptions and an amber notice in the last two weeks of a
  key or trial. Trial and free banners list the premium features and a
  "So far: …" line from real figures.
- A 402 (premium feature) from Stats shows an unlock chip in the tab; other
  402s and `licence-required` bodies produce one consistent toast.
- `@huloglobal/vendure-licence-sdk` `^0.15.0`.

## [0.13.3] — 2026-09-28

Follow-up to the 0.13.2 hardening pass.

### Added
- **Per-install audit-IP salt.** When `ipSalt` is unset, a random salt is
  generated once at boot and stored in `hulo_licence_store` (key
  `vendure-plugin-geo-block:ipsalt`, first writer wins so server and
  worker agree) instead of hashing every install's audit IPs with the same
  public constant. A boot warning says a generated salt is in use.
- **Live allow-list preview.** `GET /geo-block/presets` now includes each
  preset's `countries`; the admin page resolves the allow-list, the status
  sentence and the lockout warning in the browser from the form state
  (`ui/resolve-allowed.ts`, unit-tested against the server resolver)
  instead of the list the server computed at load time.
- Postgres corpus test (`src/pg-corpus.test.ts`, runs when `HULO_PG_URL`
  is set): every raw SQL statement in `src/` is translated by the dialect
  adapter and executed against PostgreSQL 17 with TypeORM-quoted stand-ins
  for `channel` and `geo_block_event`.
- `presetCountries(key)` is exported.

### Fixed
- **Unlicensed `site-config` contract.** The public `site-config` never
  applied the free-tier gate that `/check` applied (`mode=block`, no
  subdivisions), so a storefront caching `site-config` could render the
  soft-block banner while `/check` blocked. The gate now lives in
  `buildConfig`, so `site-config`, `check` and the simulator agree. The
  README and e2e no longer claim the free tier returns `enabled:false`.

## [0.13.2] — 2026-09-28

Reliability and security pass — no new features.

### Security
- **Client IP could be forged.** `/check` and the rate limiter trusted
  `X-Forwarded-For`, `CF-Connecting-IP`, `True-Client-IP` and `X-Real-IP`
  from any client, so anyone could send an allow-listed office address
  and walk through the block. The visitor address is now Express's
  `req.ip` (honouring the host's `trust proxy`); vendor headers are only
  read when listed in the new `trustedIpHeaders` option. IPv4-mapped IPv6
  addresses (`::ffff:…`) now match IPv4 allowlist entries; matching is
  case-insensitive.
- `?country=`/`?region=` overrides must be plain ISO codes and, when a
  `signingSecret` is set, both must be signed (`regionSig`).
- Self-update and licence activate/deactivate/purchase/portal require
  SuperAdmin; `admin/stats` authenticates before revealing the tier.
- Save validation: bounded lists, ISO country codes, known preset keys,
  parseable IPs/CIDRs (prefix ≥ 8), http(s)-only redirect and logo URLs;
  rejected values are returned in the response.

### Fixed
- **Storefront helper blocked cross-origin.** `hulo-geo.js` carried
  `Cross-Origin-Resource-Policy: same-origin`, so a storefront on a
  different origin than the API could not load it. It is now
  `cross-origin`.
- **Postgres.** Channel custom-field columns and the audit table's
  `createdAt`/`channelId` are quoted in raw SQL; `SUM(boolean)` replaced
  with `SUM(CASE …)`; the enabled flag is bound as a boolean.
- **GraphQL admin API** queried columns that do not exist
  (`customFields_huloGeoBlock…`); `geoBlockChannels`, `geoBlockSaveChannel`
  and `geoBlockSimulate` now use the real columns and the same JSON-array
  storage as the REST routes.
- `maintenanceWindow.allowedIps` is honoured; the simulator applies
  subdivisions and reports schedule, bot and maintenance verdicts like
  enforcement does.
- Schedules typed with day numbers as strings no longer block every day;
  the midnight hour can no longer render as `24:xx` (fail-open).

### Changed
- Audit rows are written with `insert` after the response (no longer
  awaited); `url` now records the referring page instead of the API URL.
- Retention defaults to 90 days / 500 000 rows (`retention: false` to
  keep everything); a `(channelId, createdAt)` index is declared on
  `geo_block_event` (run your migrations).
- Channel rules are cached for 10 s in the server process; `/check`
  answers `Cache-Control: no-store`; `/presets` and `/subdivisions` are
  cacheable for an hour.
- Bootstrap side effects (retention sweeper, claim poller) run on the
  server only.
- Admin UI: first-run "Worldwide" writes the canonical key (no false
  lockout warning), the update banner is no longer shown twice, the copy
  button copies a real `@`, timers are cleared on destroy.

## [0.13.1] — 2026-09-02

### Changed
- **Branding.** The bundled `hulo-global-logo.svg` is now the HG wordmark on the HULO black rounded square (the same mark as the huloglobal.com header), with explicit `-light` and `-dark` variants alongside the auto-switching default.

## [0.13.0] — 2026-09-02

### Added
- **Licence & billing card in the admin.** Always visible: the current state (free tier, free trial with first-charge date, monthly/annual subscription, lifetime, or master licence) with the actions that apply — start the 14-day free trial or subscribe, buy lifetime, **Manage billing** (Stripe customer portal: update card, cancel, switch plan) and **Upgrade to lifetime** (the old subscription stops billing at the end of its paid period). Requires licence SDK ^0.14.0.

## [0.12.1] — 2026-09-02

### Changed
- **The 14-day free trial is now card-backed.** Unlicensed installs run in the free tier; start the trial from the admin banner (monthly or annual → *Start 14-day free trial*) — Stripe collects a card, nothing is charged until day 15, cancel any time before then, one trial per customer — and the licence installs itself within a minute. The automatic no-card evaluation window is retired (licence SDK ^0.13.0).

## [0.12.0] — 2026-09-02

### Added
- **Buy licence from the admin.** The evaluation / free-tier banner now has a plan picker and a **Buy licence** button: checkout opens in a new tab and, once payment completes, the licence **installs itself** — no email round-trip, no `.env` edit, no restart. Renewed subscription keys are picked up automatically too. New admin endpoints `licence/purchase-link` and `licence/claim-status`.

### Changed
- Requires `@huloglobal/vendure-licence-sdk` ^0.12.0.
- The 7-day card trial at checkout has been retired: every install already gets the 14-day no-card evaluation, and paid plans now bill from day one.

## [0.11.2] — 2026-09-02

### Changed
- **Pricing.** Geo-block is now £4.95/month, £49.50/year or £99 lifetime (was £9.95 / £99.50 / £199). README updated; the 14-day evaluation is unchanged.

## [0.11.1] — 2026-09-02

### Changed
- **Licence SDK ^0.11.0.** Master licences (one key that activates every HULO plugin) and hardware-bound keys are now accepted by the runtime licence check.
- **Branding.** Refreshed HULO Global logo (inline HG monogram) in the admin UI.

## [0.11.0] — 2026-08-25

### Added
- **PostgreSQL support.** All of the plugin's SQL now runs on Postgres as
  well as MySQL/MariaDB — the licence SDK's new dialect adapter translates
  queries transparently at runtime, so no configuration is needed: the
  plugin follows whatever database your Vendure `dbConnectionOptions` use.
  Verified against PostgreSQL 17. MySQL/MariaDB installs are unaffected
  (byte-identical passthrough).

## [0.10.1] — 2026-08-25

### Changed
- The update banner's "What's new" link now opens the plugin's
  changelog page on huloglobal.com, so you can read exactly what a
  release contains before updating.

## [0.10.0] — 2026-08-23

### Added
- **One-click in-app updates.** The update banner now has an "Update
  now" button: the plugin installs the new version via your project's
  own package manager (yarn/npm/pnpm auto-detected), verifies it landed,
  and gracefully restarts under your process supervisor (pm2/systemd).
  Admin-only; the target version is verified against the npm registry;
  a failed install never restarts anything. Disable with
  HULO_SELF_UPDATE=off; force restart without a detected supervisor
  with HULO_SELF_UPDATE=force. Note: a separate worker process picks
  the update up on its next restart, and the admin UI itself refreshes
  after your next admin build.

## [0.9.1] — 2026-08-23

### Added
- **Update notifications in the admin UI.** When a newer version is on
  npm, a dismissible banner shows current → latest with a copy-ready
  install command and a link to what's new. (Update data comes from the
  existing daily registry check — no new network calls.)

## [0.9.0] — 2026-08-21

### Added
- **In-admin licence activation.** A banner on the admin page shows the
  evaluation countdown (or free-tier state) with a paste-your-key box:
  the key is verified with the exact boot-time checks and activates
  instantly — no .env edit, no redeploy. Persisted in the shared
  hulo_licence_store table and restored on boot; env/init keys always
  take precedence. New licence/status, licence/activate and
  licence/deactivate admin endpoints.

## [0.8.0] — 2026-08-21

### Added
- **14-day full-featured evaluation.** Unlicensed installs now get the
  complete feature set for 14 days instead of the restricted free tier.
  Premium blocking features now also run during the evaluation window. The clock is anchored server-side (a hashed
  instance id — no personal data), so reinstalling does not restart it,
  and it fails open: if the licence server is unreachable the plugin
  keeps running fully. After the window the plugin drops to the free
  tier; all configuration is kept and reactivates instantly with a key.
## [0.7.4] — 2026-07-30

### Fixed
- **Buttons rendered unstyled in the admin.** The page borrowed Clarity
  button classes (`btn btn-secondary` etc.) from the admin shell, but the
  built admin CSS defines `.btn` only contextually and `.btn-secondary`
  not at all — "+ Add" and friends rendered as bare native buttons.
  Every control is now styled by the component itself (`.gbtn` system).
- **Unreadable muted text.** Secondary text leaned on
  `--color-component-color-200/300`, which the admin never defines, so
  hardcoded slate fallbacks applied in both themes — unreadable on dark
  surfaces. Replaced by per-theme ink tokens.
- **Invisible control boundaries.** The admin border tokens fail
  WCAG 1.4.11 in both themes (light `#bfc3cc` ≈ 1.7:1; dark border-200 is
  *darker than the surface*, 1.01:1). Inputs/buttons/switch now use a
  dedicated `--gb-ui-border` at ≥ 3:1 per theme.

### Added
- **Accessibility, verified not assumed.** `scripts/contrast-check.py`
  simulates the shipped `color-mix()` tokens against the real admin
  theme values and checks every text/surface pair — 40/40 WCAG AA pass
  (≥ 4.5:1 text, ≥ 3:1 UI boundaries) in light and dark.
- **Enforcement toggle switch** (`role="switch"`, keyboard + focus ring)
  replaces the ON/OFF pill + button pair.
- **ARIA tabs** (`role="tablist"`/`tab`, `aria-selected`), labelled chip
  remove buttons, `aria-expanded` on collapsibles, `:focus-visible`
  rings on every control, `prefers-reduced-motion` support.
- **Sticky save bar** — stays in view, shows "Unsaved changes" with an
  amber accent when dirty, and disables Save/Discard when clean.

## [0.7.3] — 2026-07-29

### Fixed
- **Dark mode.** All semantic surfaces (success/warning/danger/info
  tints) are derived from the live theme variables with `color-mix()`
  instead of hardcoded light-mode pastels, which produced light-text-on-
  cream unreadables in the dark theme (worst: selected preset cards).

### Changed
- Active tab restyled to brand amber; IP allowlist tab shows a bypass-IP
  count badge; save bar highlights when there are unsaved changes.

## [0.7.2] — 2026-07-29

### Changed
- **Admin page redesign** on the unified HULO admin design system:
  brand hero with help drawer, plain-English status sentence describing
  exactly what the current rules do (with lockout warning), first-run
  panel, tabbed layout (Rules / Block page / IP allowlist / Simulate /
  Stats), KPI tiles and mini-bar country table on Stats.

## [0.7.0] — 2026-07-07

### Added
- **Bot / crawler allowlist.** New plugin option `botAllowlist`, defaulting
  to `'strict'` — matches every well-known SEO + social crawler
  (Googlebot, Bingbot, DuckDuckBot, Baidu, Yandex, AppleBot, Slurp,
  facebookexternalhit, Twitterbot, LinkedInBot, Slackbot, WhatsApp,
  Discord, Telegram, Pinterest, Reddit + more). Ships crawler-safe
  by default so restrictive geo rules don't silently drop search-engine
  crawls and de-index the site. Also accepts `'permissive'` (any UA
  self-identifying as bot / crawler / spider), `false` (no allowlist —
  use only when a WAF handles bots upstream), or a custom pattern
  array of strings + regexes. New audit decision `bot-allowlist`.
- **Business-hours schedule.** New per-channel custom field
  `geoBlockSchedule` — a JSON object with `timezone`, `days`, `from`,
  `to`, and `outsideAction` (`block` / `soft` / `allow`). Recurring
  weekly window per channel; outside the window the configured action
  fires. Handles overnight windows and DST via `Intl.DateTimeFormat`.
  New audit decision `schedule`. IP + bot allowlists still bypass so
  ops and crawlers never see "closed for orders".
- **Storefront drop-in helper JS** at `GET /geo-block/hulo-geo.js`.
  One `<script src>` with `data-channel-token="…"` and the store gets
  geo-blocking with zero custom code. Vanilla JS, no dependencies,
  fails open on network error, ~2 KB minified. Optional attrs:
  `data-redirect`, `data-timeout-ms`, `data-preview`. Cached
  `public, max-age=300, stale-while-revalidate=1200` (configurable via
  new plugin option `storefrontHelperMaxAgeSec`).
- **Branded block page** at `GET /geo-block/blocked?t=…&reason=…`.
  Self-contained HTML — inline CSS, no deps, HULO amber-on-navy
  identity. Renders channel `blockLogoUrl`, message, optional
  redirect CTA, and support email (new plugin option `supportEmail`).
  Returns JSON when `Accept: application/json`. Rate-limited.
- **HULO brand logo** shipped as `logo.svg` in the package root
  (globe + amber block-slash on the navy HULO frame).

### Changed
- `/geo-block/check` now runs the bot allowlist and business-hours
  schedule checks alongside the existing IP allowlist + maintenance
  window checks. Precedence: IP allowlist → bot allowlist → schedule
  → maintenance → country / region rules.
- `loadChannelRow` now includes `geoBlockSchedule` and the previously-
  missing `geoBlockAllowedSubdivisions` field, so subdivision rules
  now round-trip correctly through the storefront `/check` path.

### Fixed
- Subdivision map (`geoBlockAllowedSubdivisions`) was defined as a
  channel custom field but never read into the runtime config on
  `/check` — the storefront verdict ignored it. Now honoured
  end-to-end (on licensed installs — unlicensed still forces the
  map to empty per the 0.4 tier gates).

## [0.6.0] — 2026-07-04

### Added
- Boot-time compatibility check via the new SDK helper
  `warnIfIncompatibleVendure()`. Logs a non-fatal warning when the runtime
  `@vendure/core` version is outside the tested range. Silent when inside;
  fail-open on unparseable versions.

### Changed
- Peer dep on `@vendure/core` tightened to `>=3.5.0 <4.0.0` — Vendure 3.5,
  3.6 and 3.7 are all covered. Anything under 3.5 has never been tested;
  anything from 4.0 upwards is deferred until the changelog is reviewed.
- Uses `@huloglobal/vendure-licence-sdk@^0.6.0`.

## [0.5.0] — 2026-06-23

### Added
- Vendure Admin API GraphQL extensions. Operator endpoints are now
  first-class GraphQL queries and mutations alongside the existing REST
  admin endpoints: `geoBlockPresets`, `geoBlockChannels`, `geoBlockStats`
  (paid), `geoBlockSaveChannel`, `geoBlockSimulate` (paid).
- Storefront paths (`/geo-block/check`, `/geo-block/site-config`) stay
  REST — they're anonymous, high-frequency, cacheable at the edge, and
  GraphQL was never the right shape for them.

## [0.4.0] — 2026-06-23

### Added
- Tier-gating on every premium feature via the SDK's `isLicensed()`
  helper. Unlicensed installs get:
  - only the 5 free-tier region presets (Worldwide, UK, EU, North
    America, Oceania) instead of all 37;
  - `mode` forced to `block` — no soft-block;
  - no audit log persistence;
  - no subdivision map honoured;
  - 402 on the stats + simulator endpoints.

  Commenting out a boot check no longer unlocks anything — the gates
  are enforced at each call site.
- Anti-tamper heartbeat via the SDK. Anonymous daily fingerprint of
  the embedded public key + verifier source. No personal data.

### Changed
- Relicensed the GitHub source to AGPL-3.0. Published npm builds remain
  under the commercial licence documented at
  <https://huloglobal.com/legal/terms/>.
- npm builds now include Sigstore provenance attestations.

## [0.3.2] — 2026-06-21

### Changed
- 44px minimum tap targets on every interactive element in the admin UI.

## [0.3.1] — 2026-06-21

### Changed
- Comprehensive README refresh — documents the full v0.3 feature set
  including the 37 region presets, generic subdivisions catalogue,
  security primitives, and opt-in retention.

## [0.3.0] — 2026-06-20

### Added
- Generic country-subdivisions schema. New channel custom field
  `geoBlockAllowedSubdivisions` storing a JSON map
  `{ "US": ["CA","NY"], "DE": ["BY"] }`. Storefront enforcement checks
  both the new map and the legacy GB-only field.
- Curated subdivision catalogue for 11 countries (GB, US, CA, AU, DE,
  IT, FR, ES, IN, BR, MX) — 200+ subdivisions, surfaced at
  `GET /geo-block/subdivisions`.
- Admin UI: subdivisions hidden behind a toggle by default; pick any
  country to apply a subdivision filter.
- Rate limiter (120 requests / 60s default) on `/site-config` + `/check`.
- HMAC-gated `?country=` override on `/check` (`signingSecret`).
- Hashed audit IPs by default (`hashAuditIps`, `ipSalt`).
- Security headers on every response.
- Opt-in retention sweeper via `options.retention`.

## [0.2.3] — 2026-06-20

### Changed
- Mobile-friendly admin UI — channel row + tab bar stack and scroll
  horizontally, preset and mode grids collapse to single column.

## [0.2.2] — 2026-06-20

### Changed
- Republish targeting `@huloglobal/vendure-licence-sdk@^0.2.0`.

## [0.2.1] — 2026-06-20

### Added
- `UpdateChecker` integration — `/geo-block/status` endpoint returns
  version + update info; admin banner appears on new releases.

## [0.2.0] — 2026-06-20

### Added
- **37 region presets** (up from 8) — EU, EEA, EFTA, Schengen, Nordic,
  Baltic, Benelux, DACH, Iberia, Balkans, GCC, MENA, ASEAN, APAC, East
  Asia, South Asia, LATAM, Central America, Caribbean, Africa, G7, G20,
  BRICS, OECD, NATO, Five Eyes, Commonwealth, English-speaking, and more.
- **Soft-block mode** — per-channel `mode` field (`block` or `soft`).
  Soft mode renders the storefront with a "we don't ship here" banner
  instead of hiding it.
- **IP allowlist with IPv4 CIDR** — per-channel list of IPs / ranges
  that bypass every rule. For offices, oncall, payment processors.
- **Audit log** — new `GeoBlockEvent` entity records every block
  decision (country, region, IP, UA, reason).
- **Stats endpoint** — `GET /geo-block/admin/stats` returns block totals,
  top blocked countries, daily series and reason breakdown.
- **Simulator endpoint** — `POST /geo-block/admin/simulate` dry-runs a
  hypothetical visitor against current rules without persisting anything.
- **Custom block page** — per-channel `blockMessage`, `blockRedirectUrl`,
  `blockLogoUrl` fields.
- **Scheduled maintenance window** — plugin option for a one-shot
  date-range lockdown (every visitor blocked except the IP allowlist).
- **Per-request `/geo-block/check` endpoint** — visitors can be checked
  on the fly with logging to the audit table.
- **Presets catalogue endpoint** — `GET /geo-block/presets` lists every
  preset with metadata (kind, description, country count).
- Redesigned admin UI: five tabs (Rules / Block page / IP allowlist /
  Simulate / Stats) with filterable preset picker, soft/hard mode
  toggle and a live simulator.

### Changed
- Admin UI now calls `/geo-block/admin/*` directly (no `/ees/` prefix).
- `isAllowed()` and `ipMatchesAny()` exported for downstream use.

## [0.1.0] — 2026-06-19

### Added
- `GeoBlockPlugin` registering five Channel customFields per channel
  (enable toggle, region presets, allowed countries, blocked countries,
  UK region sub-filter).
- Public `/geo-block/site-config` endpoint serving a flat resolved
  allow-list per channel.
- Admin endpoints `/geo-block/admin/channels` and `/geo-block/admin/save`.
- Dedicated admin UI page with mode picker, region preset cards, chip
  pickers, live preview of the resolved allow-list.
- `resolveAllowedCountries` exported as a pure helper.
- Licence verification via `@huloglobal/vendure-licence-sdk` with
  revocation polling.

[0.6.0]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.6.0
[0.5.0]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.5.0
[0.4.0]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.4.0
[0.3.2]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.3.2
[0.3.1]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.3.1
[0.3.0]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.3.0
[0.2.3]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.2.3
[0.2.2]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.2.2
[0.2.1]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.2.1
[0.2.0]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.2.0
[0.1.0]: https://github.com/exceeded/vendure-plugin-geo-block/releases/tag/v0.1.0
