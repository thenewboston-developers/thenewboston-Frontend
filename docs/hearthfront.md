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

## Source attribution

The user supplied `Battle-Core-master.zip`. Its code and visual assets were migrated into the existing app rather than embedding or contacting the standalone deployment. The original MIT notice is retained in `docs/licenses/hearthfront-MIT.txt`.
