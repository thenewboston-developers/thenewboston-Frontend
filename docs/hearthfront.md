# Hearthfront

Hearthfront is the full card game migrated from the user-provided Battle Core source. It is available at `/hearthfront` and listed on `/games` alongside the site's other games.

The migrated interface preserves campaigns, collection and deck editing, marketplace and packs, wallet transfers, profiles and completed-battle reviews, the practice yard, alliances, crafting, wars, and responsive artwork. Internal hash links stay inside `/hearthfront`, including shareable profiles and battle reviews. The Games hub can resume an unfinished normal battle.

The game uses thenewboston's existing login and JWT API transport at `/api/hearthfront/`. It has no separate password or Core account login. Its game coins are independent of TNB and the site's reward fund. Source game mechanics and numeric balancing remain intact.

## Integration boundaries

- Lazy-load the game route so the card game does not inflate unrelated page bundles.
- Scope imported styles to the game root; leaving Hearthfront must not restyle site navigation, forms, or other games.
- Reset private game state and invalidate stale requests when the authenticated site identity changes.
- Serve original images and supplied attack recordings from `/static/hearthfront/` so deployment cannot collide with other games' assets.
- Use the host's monitoring and analytics rather than initializing standalone providers a second time.
- Keep public reviews silent, cancel pending effects when leaving battle, respect sound preferences and reduced-motion settings, and preserve keyboard-accessible controls.
- Retain original definition IDs even when a character's display name differs. Rarity and starter status are separate gameplay properties.

The artwork includes all four edition rosters, eight craft-only items, world scenes, chapter crests, and responsive image derivatives. Source audio is limited to existing uploaded nonmusical material; there is no added soundtrack.

## Deployment

Deploy the matching backend migration first. No new frontend credentials or separate service are required: the existing API base URL, authentication, S3 upload, and CloudFront invalidation paths are reused.

Run the repository's type, test, lint, formatting, and production-build checks. Validate the Games tile, direct `/hearthfront` navigation, public profile/review hashes, existing-account login, a normal battle, and the narrow-screen navigation. Verify that leaving the game restores the normal site presentation.

Backend rules, operational checks, database behavior, and the data-import boundary are documented in [the backend Hearthfront guide](https://github.com/thenewboston-developers/thenewboston-Backend/blob/master/docs/hearthfront.md).

## Browser integration check

The separate **Hearthfront Browser Smoke** workflow runs for changes to the game, its assets, Games, and shared integration code. Its runner is pinned to Ubuntu 24.04, which Playwright 1.57.0 supports, so updates to `ubuntu-latest` cannot change browser compatibility. It builds the frontend with Node 22.16.0, checks out backend `master`, and installs that checkout's locked dependencies with Python 3.13 and Poetry 1.8.3. PostgreSQL 16 and Redis 6 are disposable workflow services; Playwright 1.57.0 and Chromium are installed only in the runner's temporary directory. The workflow uses no deployment credentials and does not deploy.

The harness in `scripts/hearthfront-browser/` creates a fresh database and an ordinary site user, migrates the real backend, runs `verify_hearthfront`, and serves the production build with an HTTP API proxy to Daphne. The browser signs in through the normal site form. It checks Collection, Chapters, Marketplace, Workshop, Alliance, mobile navigation and a turn submitted at 390px width, campaign start, resuming the same battle from Games, conceding, keyboard hand resizing, remaining-deck dismissal, requested images, and Games style isolation after leaving the route. Browser HTTP requests are restricted to the two local test origins, preventing the production shell's analytics tags from sending fixture traffic. The harness drops its temporary database and stops its servers on exit.

Every run preserves `test-results/hearthfront/` as a GitHub Actions artifact, including screenshots, the Playwright trace, a JSON result summary, and bootstrap/API/browser logs. The backend commit tested is recorded in `bootstrap.log`. A failed check prevents a successful browser job; the existing quality-assurance and deployment workflows are unchanged.

For a local run, provide PostgreSQL and Redis on loopback using the workflow's test-only database credentials, a checkout of the backend, and a production frontend build made with `REACT_APP_API_URL=''`, `REACT_APP_WS_URL=ws://127.0.0.1:18766`, and `GENERATE_SOURCEMAP=false`. Set `HEARTHFRONT_PLAYWRIGHT_DIR` to a temporary npm prefix containing `playwright@1.57.0`, install its Chromium browser, then run the harness using the backend's Poetry environment:

```sh
poetry run python /path/to/thenewboston-Frontend/scripts/hearthfront-browser/run.py \
  --backend-dir /path/to/thenewboston-Backend \
  --frontend-build /path/to/thenewboston-Frontend/build \
  --artifacts /path/to/thenewboston-Frontend/test-results/hearthfront
```

`--postgres-port` and `--redis-port` support alternate local service ports. The harness always binds its API and frontend servers to loopback and isolates Django settings from inherited deployment overrides.

## Source attribution

The user supplied `Battle-Core-master.zip`. Its code and visual assets were migrated into the existing app rather than embedding or contacting the standalone deployment. The original MIT notice is retained in `docs/licenses/hearthfront-MIT.txt`.
