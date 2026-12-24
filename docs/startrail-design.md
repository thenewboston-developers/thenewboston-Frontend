# Startrail: research, design, and release notes

Research date: December 24, 2026. The game lives at `/startrail/home` and is featured on `/games`.

## Product hypothesis

A small browser game should make its first interesting decision easy to reach. Startrail is a spatial route puzzle: collect up to eight stars and reach the portal in eighteen moves. Orthogonal movement, rocks, and a trail that cannot cross itself create tradeoffs without requiring several input systems. The target is a short, thoughtful round; there is no time limit or speed bonus.

The research below informed the design. These are practitioners' experiences, not controlled evidence that Startrail will improve retention. Validate that hypothesis with first-time play and the existing analytics before adding more modes or progression systems.

## Sources and the decisions they informed

| Primary source | Relevant observation | Startrail decision |
| --- | --- | --- |
| [Josh Wardle, Wordle creator, interviewed on Syntax](https://syntax.fm/show/430/creator-of-wordle-josh-wardle/transcript) | Wardle describes a shared daily puzzle and player-created result sharing that communicates progress without disclosing the answer. He also discusses local storage and keeping accounts optional. | One board per UTC date; a compact result with stars, moves, and that date's link; no route in share text; guest play and local progress. |
| [Loïc Roger, Blumgi founder and Stickman Hook co-creator, interviewed by Poki](https://poki.com/blog/developer-spotlight-blumgi-games-part-1) | Roger emphasizes a fast start, small builds, clear goals, and the difference between strategic depth and complicated UI. He uses first-session recordings and funnels to diagnose confusion. | One movement rule; an immediately playable board; lazy loading; legal moves made visible; instrumentation of the first move and completion. |
| [Gabriele Cirulli, 2048 creator, interviewed by hey.gg](https://www.hey.gg/blog/2048) | Cirulli describes readable tile motion as a practical improvement that helped players follow what happened, alongside careful visual polish. | A visible connected trail, distinct collected stars and obstacles, immediate counters, restrained transitions, and reduced-motion support. |
| [Alexey Davydov, Flazm founder, interviewed by Defold](https://defold.com/2021/06/01/Developer-Case-Study-Flazm-and-Poki/) | Flazm introduces its mechanics through gentle early levels, then adds difficulty and optional mastery goals. | Optional small practice introduction; reaching the portal is a success, while collecting every star and using fewer moves provide mastery goals. |
| [Poki's official easy-access and onboarding guidance](https://developers.poki.com/guide/easy-access) | The guidance advocates small downloads, playable first screens, forgiving onboarding, visual explanation, and portrait mobile support. | No required login or matchmaking; no additional game engine dependency; a responsive board with touch and keyboard controls; undo before finishing. |

## Rules and player experience

- Every normal board is 6 by 6. A route starts at cell 0 and ends at cell 35. Cells use row-major indices.
- Move one cell horizontally or vertically. Rocks and previously visited cells cannot be entered.
- Each step uses one of eighteen moves. Every star is worth one star; stars only count in a completed route that reaches the portal.
- Players may undo and reset while planning. Reaching the portal offers an explicit finish action so an accidental tap need not commit the route.
- Rank completed routes by stars collected, then by fewer moves. Equal results share a place; the game does not reward reflexes or early submission.
- Retry the daily board freely. The leaderboard is explicitly a best-result leaderboard, not a first-attempt contest.
- Practice has unlimited generated boards. A small tutorial is available without becoming a prerequisite for daily play.
- Signing in is optional. A signed-in player can explicitly save a completed daily result. Sharing uses the existing preview and editable feed composer; it never posts automatically.
- Collecting all eight stars on a daily board qualifies for the existing community game fund's configured TNB reward. At launch this is 100 TNB. The server pays at most once per account and daily date, even across rules versions. Practice and tutorial runs do not pay.
- Players can sign in after playing to save and claim their daily result. Claims are accepted for today and yesterday in UTC. If funds are unavailable, the score still saves and an explicit claim retry is available within that window. GET requests never move coins.
- Symbols and labels supplement color. Board cells are real controls with keyboard access, visible focus, and a live move summary.
- Storage failure does not prevent play. Saved routes are checked against their board and rules before restoring them.

## Integration and API boundary

The frontend adds a lazy route and a separate puzzle entry in the game catalog. Startrail participates in recent games, navigation highlighting, page titles, and shared-result previews. Daily rewards use the existing game fund and wallet ledger, appear in the games hub's earners, and are included in a separate profile puzzle record. Play is free; there are no entry fees or stakes.

The Django backend owns board generation and validates submitted routes. The browser renders the returned board and checks moves locally for immediate feedback. It never submits an authoritative score.

| Endpoint | Purpose |
| --- | --- |
| `GET /api/startrail/board` | Today's board, the next daily reset, an optional personal best, and reward availability/eligibility. |
| `GET /api/startrail/board?date=YYYY-MM-DD` | A daily board selected by its date, including shared links. |
| `GET /api/startrail/board?seed=N` | A practice board from an unsigned 32-bit integer seed. |
| `GET /api/startrail/leaderboard?date=YYYY-MM-DD` | Up to twenty best daily results and the viewer's own result. |
| `POST /api/startrail/results` | An authenticated submission containing only `date`, `rules_version`, and `path`; saves the best result and attempts an eligible daily reward. |
| `POST /api/startrail/reward` | Explicit authenticated retry for a previously saved perfect daily result, identified by `date`. |

Daily dates use UTC and come from the server. The server accepts today's and yesterday's completed runs, allowing a player to finish across midnight. Historical boards remain playable within the supported archive window but cannot receive new leaderboard scores. A board already in progress is not silently replaced at midnight.

Version 1 board generation guarantees a route that collects all eight stars within the budget. The server reconstructs that board when checking a submitted path. Unique user/date/version records and serialized updates preserve the best result under simultaneous submissions. A separate unique user/date reward identity prevents duplicate credits across rules versions. Fund and wallet locks keep debits and credits atomic, while a payout failure leaves the valid score saved for retry. An already-paid response is a receipt for the original payment, never an additional payment.

Validation proves that a route follows the rules, not that a human found it without assistance. Public deterministic puzzles can be solved by software. The economic limits are one funded reward per account per daily date, the claim window, the existing fund balance, and request throttling. The leaderboard remains a casual best-result comparison. Monitor reward spending alongside engagement before changing these limits or amounts.

## Measurement

Use the app's existing PostHog setup, privacy choices, internal-traffic labeling, and sign-in identity handling. Do not create a second analytics identity. Do not record routes, seeds, usernames, or raw request data in custom events.

The Startrail page emits bounded events for `startrail_ready`, `startrail_started` (the first legal move of an attempt), `startrail_finished`, `startrail_replayed`, `startrail_mode_selected`, `startrail_score_saved`, and `startrail_score_save_failed`. Properties identify the mode and guest/member state and, where appropriate, the numeric star/move result. `startrail_share_opened` measures an explicit share-preview request, not a completed external post; `startrail_reward_claim_requested` measures an explicit retry request, not a confirmed payment. Use paid ledger records for actual TNB rewards. Existing game selection, page view, API outcome, and resume events cover discovery and return visits.

After launch, evaluate:

1. Unique visitors who see the game, make a first legal move, and finish a route. Separate daily, practice, and tutorial modes.
2. The fraction of finishers who try again, improve their result, or start another practice board.
3. D1 and D7 return among first-time players, using distinct users rather than repeated readiness events.
4. Mobile versus desktop completion and first-interaction rates. Check that players recognize the portal and know they can undo.
5. Score-saving, reward-claiming, and board-loading failures alongside player behavior. Reconcile rewarded daily records against the existing wallet ledger, and compare funded claims with unique daily finishers.

Exclude internal/test traffic and verify guest-to-member identity stitching before interpreting the funnel. A launch-day sample cannot establish D7 retention. Watch first-time sessions only within the application's existing recording/privacy controls. Change confusing onboarding before adding more content.

## Release and verification

Deploy the backend first so the new endpoints and result table exist before the frontend is published. Both changes use the existing master-branch CI/CD workflows. No new credentials, services, workers, or scheduled tasks are required.

The release checks cover board determinism and solvability, route validation, stars/move ranking, invalid inputs, authentication, concurrent result updates and reward claims, balance conservation, duplicate payouts, insufficient-fund retries, keyboard/touch interactions, undo and completion, safe progress restoration, saving and retry, navigation, profile puzzle records, and spoiler-free sharing. Also inspect desktop and portrait layouts and a full guest round in a browser. Frontend static checks, type checking, tests, and production build remain the release gates.
