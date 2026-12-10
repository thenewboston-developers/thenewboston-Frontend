## Project setup

Create a `.env.development` file.

```
REACT_APP_API_URL=http://127.0.0.1:8000
REACT_APP_WS_URL=ws://127.0.0.1:8000
```

## Product analytics

PostHog runs in production builds when `REACT_APP_POSTHOG_KEY`, `REACT_APP_POSTHOG_HOST`, and `REACT_APP_POSTHOG_UI_HOST` are configured. Use the public project token from the **thenewboston** project (project ID `756373`, US Cloud), `https://e.thenewboston.net` as the managed proxy ingestion host, and `https://us.posthog.com` as the UI host for PostHog links and the toolbar. No personal API key belongs in the browser. Development and test builds do not send analytics; missing configuration leaves local builds usable.

Production builds receive these values from GitHub Actions secrets `PROD_POSTHOG_KEY` and `PROD_POSTHOG_HOST`, and repository variable `PROD_POSTHOG_UI_HOST`. The deployment checks they are present before building. Keep `https://thenewboston.net` in the project's authorized URLs so the toolbar can launch on the production site. The proxy's DNS record must match PostHog's reverse proxy setup; wait for its ready status and valid certificate before changing the ingestion host. For a local production smoke test, put the values in the ignored `.env.production.local` file, run `npm run build`, and serve `build/` with an SPA fallback.

Before uploading a build to S3, the deployment fetches the proxy's SDK configuration and feature flags. These checks validate HTTPS, cross-origin access from the production site, and expected response formats without capturing analytics events. Run the same check with `python3 .github/scripts/verify_posthog_proxy.py` when troubleshooting; it reads `REACT_APP_POSTHOG_HOST` and `REACT_APP_POSTHOG_KEY` from the environment.

The integration records route-based pageviews, clicks, rage/dead clicks, page leaves, web vitals, authentication prompts, and allowlisted API operation outcomes. `api_operation_started`, `api_operation_succeeded`, `api_operation_failed`, and `api_operation_cancelled` include a static operation/endpoint, HTTP method/status, and duration. These generic API events exclude search text, request/response bodies, headers, tokens, balances, amounts, and recipient IDs. Use the `operation` property to investigate API failures; use the dedicated game events below to measure gameplay and rewards.

### Tribes blocker analytics

Rendered Tribes work, build, inventory, military and market controls report `game_blocker_presented`, `game_blocker_resolved`, and `game_blocker_remedy_clicked`, including disabled controls before a submit. All three carry `game=tribes`, a fixed `action` and `screen`, numeric `tournament_id`, and one fixed `reason`: `pack_full`, `queue_full`, `insufficient_materials`, `missing_facility`, or `permission_denied`. Work controls also carry a fixed `work_kind`. Remedy clicks add a fixed `remedy` identifier such as `open_storage`, `open_queue`, `switch_material_source`, `build_facility`, `gather_materials`, or `craft_materials`; labels, error text and request payloads are never event properties. Country storage fullness is not labelled pack fullness.

Each visible control reports a reason once until that blocking condition clears. Polls, timer ticks, rerenders and StrictMode effect replay do not repeat it. A selected remedy is reported once per identifier in that episode. Resolutions require an explicit cleared condition; switching recipes/buildings, hiding a form or leaving a screen does not resolve the old blocker. Choosing a usable materials source can resolve the same action's shortage. A later recurrence starts a new episode. Presented/resolved events are observations; remedy clicks are player activity.

For conversion, order presented → remedy clicked → resolved → backend `tribes_action_succeeded` by person/session, `tournament_id` and `action`. Browser `game_action_requested` carries tournament and bounded screen context, but is not evidence that the action succeeded. Background `tribes_work_completed` is emitted by the backend outbox, separately from cancellation, with `completion_outcome` (`finished` or `pack_full`), `item`, `quantity_produced`, `planned_duration_seconds` and `actual_duration_seconds`, plus `job_id`, `work_kind`, `tournament_id` and `activity_type=background`.

### Game analytics

The browser records `games_viewed`, `game_selected`, `game_lobby_viewed`, `game_match_viewed`, `game_start_requested` (computer-play intent), `game_challenge_requested`, `game_reward_offer_viewed`, `game_signup_clicked`, `signup_started`, and fund contribution attempts/failures. Reward-offer exposure means at least half of the message entered the viewport; polling and rerenders do not create additional exposures. Browsers without IntersectionObserver do not report impressions. A guest-win offer is hypothetical and is never counted as a payment.

The backend owns `game_started`, `game_engaged`, `game_completed`, `game_reward_decided`, `game_reward_paid`, `game_fund_deposited`, and `signup_completed`. `game_started` means a match became active; `game_engaged` means the participant made their first successful human move, distinguishing opening a match from actually playing. Use these committed events for completions, earners, contributors and amounts, not browser request success or a viewed result. A human match has a lifecycle event for each participant; count distinct `(game, match_id)` for matches, events for participant plays, and unique persons for players. Game names use underscore slugs (for example `connect_five` and `dots_and_boxes`). Game analytics deliberately includes numeric match/account IDs, reward/deposit amounts and currency; server person properties may include public username/profile links so recipients can be identified. It does not include wallet credentials or balances.

Only requests to the configured API origin and `/api/` path receive the browser's PostHog distinct/session IDs, internal-traffic flag and bounded game-attribution headers. Disabled analytics, browser Do Not Track and SDK opt-out send `X-POSTHOG-OPT-OUT: 1` instead. Attribution is limited to the current tab, current anonymous identity and 30 minutes since the last game-related touch. The last game/match and offer/click flags accompany signup; login, signup and logout clear that context. Signup identifies the same anonymous visitor with the numeric account ID before further authenticated requests. These links measure observed conversion, not the causal effect of coin incentives; that requires a controlled experiment.

Clicks are told apart by name, because their text and attributes are masked. `analyticsArea` and `analyticsTarget` from `utils/analyticsAttributes` (or the `analyticsName` prop of `Button`) add the `click_area` and `click_target` properties to every click, dead click, and rage click on or inside an element. Name new navigation items and calls to action the same way, with static names only. Scroll depth is measured in the main scrollable area. Paths that only redirect (`/exchange`, `/currencies`, `/wallets`, `/connect-five`, `/feed`) are not counted as pageviews. The referring site is reported as an origin without a path or query string, and campaign parameters are not collected.

Events from a browser that a staff member has signed in on carry `internal_traffic: true`, signed in or not. Exclude that property under "Filter out internal and test users" in the PostHog project settings to keep staff activity out of reports.

Signed-in visitors use their numeric account ID as the analytics identity. Logout and account switches reset analytics identity. Event metadata URLs omit query strings, hashes, and dynamic IDs; explicit game metadata may include numeric match IDs. Autocapture masks element text/attributes and does not capture input values or clipboard contents. Replays show page text, non-password inputs, images/media, canvas game animations, and rendering attributes. Password inputs remain masked; `[data-private]` and `.ph-no-capture` elements are blocked, and `.ph-mask` text remains masked. Mark any future credential or signing-key UI private before rendering it. Replays exclude console logs, network details, and JSON-LD. Browser Do Not Track is respected. Detailed exception reporting remains in Sentry.

Session replay is enabled for a 10% sample with 30-day retention in the PostHog project settings; analytics events are not sampled. Project masking settings should match the SDK: `maskAllInputs: false`, `maskTextSelector: ".ph-mask"`, and `blockSelector: "[data-private], .ph-no-capture"`. The SDK sets these explicitly and uses `maskAllElementAttributes: false` so an old project-wide mask cannot hide the page again. Console/network capture remains disabled and IPs remain anonymized. Event URLs are still sanitized, while replay DOM attributes retain the original asset and link URLs so pages render correctly. This applies to new recordings after deployment; previously masked content was never captured and cannot be restored. The project token is public ingestion configuration; keep administrative credentials out of source control and frontend environment variables. Browser traffic uses the PostHog-managed reverse proxy to reduce ad-blocker gaps while preserving the existing Do Not Track and opt-out handling ([PostHog proxy documentation](https://posthog.com/docs/advanced/proxy)).

### Coverage across all games

The shared gameplay events cover all eight board games, all six casino games, and Tribes. `game_ready` means the lazy route rendered, not that its API data finished loading. `game_load_failed` records a failed route render/download without sending exception text. `game_exited` records an observed departure from a game context; moving among tabs in the same Tribes tournament does not count. `game_resumed` means a previously visible game tab became visible again after being hidden. Neither event proves abandonment or next-day retention, and elapsed time is wall-clock time, not active play time. No unload handler tries to infer a completed game or abandonment.

| Signal | Events and interpretation |
| --- | --- |
| Help | `game_help_opened`, `game_help_closed`, `game_help_viewed`: existing rules, guide and paytable interactions. Static instructions have no artificial open event. |
| Intent and recovery | `game_action_requested`, `game_action_retried`, `game_action_blocked`, `game_action_failed`, `game_recovery_state_changed`: casino and Tribes commands, fixed blockers and uncertain receipt recovery. A retry is not another successful action. |
| API failures | `game_request_failed` classifies failed game API requests with bounded reasons/status; no URL IDs, payloads, response bodies or error messages. |
| Loaded context | `game_context_loaded`, `game_section_viewed`: Tribes eligibility/phase/viewer role and section navigation; casino loaded state. Use these to separate spectators from eligible players. |
| Queue and visible blockers | `game_queue_state_changed` reports changed Tribes queue snapshots; `game_blocker_presented` reports casino availability/recovery blockers. These observations are not attempted actions. |

`activity_type` separates direct player interactions, navigation and observed state. Identical polls do not repeat state events; changed background state is still an observation, never proof of a return. Server-owned `tribes_action_succeeded`, `tribes_first_productive_action`, `tribes_work_queued`/`tribes_work_completed`, and `casino_round_started`/`casino_round_completed` are documented in the backend's `DEPLOY.md`. Server background and organizer events must be excluded from active-player retention. New browser metadata uses runtime value allowlists and contains no chat, tribe names, cards, seeds, amounts or receipt IDs. Replay visibility follows the configuration above, and opt-out behavior remains in effect.

Suggested reports: board-game view → start → engage → complete; eligible Tribes context → first productive action → queued work, then a later player visit/action after completion; casino ready → round start → round completion. Break down blockers by game/reason and Tribes phase/viewer role, inspect replays for context, and measure unique people returning on later days. Exclude `internal_traffic=true`, use fixed conversion windows, and start comparisons at the deployment date: no historical events are backfilled.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.\
You will also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can’t go back!**

If you aren’t satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you’re on your own.

You don’t have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn’t feel obligated to use this feature. However we understand that this tool wouldn’t be useful if you couldn’t customize it when you are ready for it.

## Casino game pages

Slots, Roulette, and Plinko have independent page modules at `src/pages/Slots`, `src/pages/Roulette`, and `src/pages/Plinko`, with canonical routes `/slots/home`, `/roulette/home`, and `/plinko/home`. Each game owns its stage, rules presentation, and game-specific controls. The Games catalog uses their thumbnails alongside the existing card conventions, with a separate section labeled for TNB wagers.

Shared wallet handling, wager requests and recovery, fund controls, receipt verification, and history remain in `src/components/Casino`, `src/api/casino.ts`, and the casino utilities/types. Wager payloads and user-scoped pending-request storage keys are unchanged. Receipts include an optional `wallet_modified_date` alongside `wallet_balance` so the wallet updates immediately and rejects older snapshots; clients still support older receipts without that field. Legacy `/casino/slots`, `/casino/roulette`, and `/casino/plinko` links redirect to the canonical game pages while preserving query strings and hashes.

Plinko v1 has 12 rows and 13 pockets, with whole-TNB multipliers `[50,18,8,3,1,0,0,0,1,3,8,18,50]`. A single fairness draw below 4,096 becomes 12 bits from most to least significant (0 left, 1 right); the sum selects the payout pocket. Its theoretical return is 3,898 / 4,096. The SVG animation follows the settled receipt, supports reduced motion, and holds the result until landing. Unknown rules, rows, or payout tables disable new wagers until the client is updated. The browser verifier independently recomputes the commitment, path, pocket, and payout.

Plinko allows up to eight balls to animate at once. Each manual click places one wager at the displayed per-ball amount; another drop is available after the previous server request is confirmed, without waiting for its animation. Only one request can remain unresolved, and uncertain responses pause new wagers until the same saved request is recovered. Every ball has its own receipt and animation clock. Optional drop, peg, and landing sounds default to off, persist per browser, and stop immediately on mute, hidden tabs, or navigation. Restored receipts never replay sounds.

Let It Ride v1 is an interactive game at `/let-it-ride/home` (`src/pages/LetItRide`): three equal bets on a five-card poker hand, two of which can be pulled back, one after seeing three cards and one after the first community card. Its rules, paytable and best-play strategy live in `src/utils/letItRide.ts`; `src/utils/letItRide.test.ts` solves every possible deal to prove that the strategy shown by the Hints toggle is the best play and that it loses exactly 7,979 / 249,900 of one bet. The page deals and decides through the shared interactive endpoints (`/api/casino/bets/active` and `/api/casino/bets/{request_id}/actions`), saves each deal and decision before sending it so a retry can never bet or decide twice, and never shows what a hand paid before its last card has turned. A table whose rules version or paytable differs from the page's own disables new deals until the page is refreshed. `src/utils/letItRideFairness.ts` re-deals the five cards from the revealed seed and recomputes the payout.

When a wager is refused because another game's hand is unfinished, Slots, Roulette and Plinko ask the casino which game it is and link to that page.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

## Tribes

Tribes lives at `/tribes` and `/tribes/tournaments/:id/:section`. Tournaments use real countries, elected leaders, a connected land-and-sea map, and a 16 × 16 tile view for each plot. Members gather and craft, place autonomous buildings, collect stored production, upgrade buildings, and grow permanent shelter. Infantry and the old per-plot building/worker limits are removed.

The country screen supports anonymous open voting, public closed votes, invitations, applications and atomic moves with a population-based immigration fee. Every country begins with a warehouse, a food store and a treasury on its capital, and can never have a second of any of them: all of its room for goods is in the warehouse and the food store, and clicking either on the map opens the same shelves as the Inventory tab. Warehouse, food store and personal pack capacity includes sale commitments and reserved work. Gathered goods always go to the gatherer's pack, and crafted goods go back to where their materials came from. Personal trades use a wallet; country trades use its treasury. Weapons and defenses are built on the tile they stand on, from the build menu; only leaders move, aim and list weapons, and defenses are never moved or sold. World-map ranges count plots, including sea.

The existing Redux identity, tournament routes, chat, country activity and durable action UUID retries remain in use. Plot detail is fetched separately from `/api/tribes/plots/:plotId?tournament_id=:tournamentId`; tiles never live in the full tournament response. No hidden richness appears in the plot view. The server validates every placement, storage movement, fee, permission and financial action. Uncertain responses retain their receipt until retried.

Land, immigration, opening-market and speed-up revenue funds computer-game rewards at settlement. This frontend must ship with the matching backend and workers only after the documented Tribes cutover. It does not understand obsolete gameplay state. No production deployment is part of local development.

Run `CI=true npm test -- --watchAll=false --runInBand --testPathPattern=Tribes` for country UI, placement, market permission, receipt recovery and private chat coverage. Also run `npm run typecheck`, `npm run lint:fix`, `npm run prettier` and `npm run build`.

<!-- Tribes v3: placeholder for upcoming frontend changes. -->
