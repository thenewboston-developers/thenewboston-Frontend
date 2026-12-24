# Hearthfront media

All production artwork and elemental attack recordings come from the uploaded game source. The frontend serves them locally; loading a card or playing an attack does not contact an image or audio generation service.

| Material | Location |
| --- | --- |
| Character, item, crafting, world, chapter, and crest artwork | `public/static/hearthfront/images/` |
| Responsive card derivatives | `public/static/hearthfront/images/cards/` |
| Responsive landscape derivatives | `public/static/hearthfront/images/world/responsive/` |
| Four existing browser attack recordings | `public/static/hearthfront/sounds/attacks/` |
| Original WAV masters, excluded from the browser build | `assets/hearthfront/audio-originals/` |
| Preserved standalone game icon | `public/static/hearthfront/favicon.svg` |
| Portrait mappings and responsive manifests | `src/pages/Hearthfront/characterPortraits.ts`, `cardImageManifest.ts`, `worldImageManifest.ts` |

The original 514 production media files are preserved, with the logo crest filename renamed for Hearthfront. Image components retain responsive sources, reserved dimensions, lazy decoding/loading, and original-file fallbacks. User-uploaded avatars, forts, and alliance emblems are served by the game API and are not static frontend assets.

The two original maintenance scripts are adapted to this repository's paths. They preserve source artwork and produce content-versioned delivery filenames. They require a local Python environment with Pillow:

```sh
python3 scripts/prepare_hearthfront_card_art.py
python3 scripts/prepare_hearthfront_world_art.py
npx prettier --write src/pages/Hearthfront/cardImageManifest.ts src/pages/Hearthfront/worldImageManifest.ts
```

These scripts are for deliberate future asset updates. The migration reuses the supplied derivatives without regenerating artwork. Keep all game styles scoped to `.hearthfront`; do not restore global `:root` or `body` selectors.

The decorative world backdrop is derived from the generated manifest and assigned as an inline CSS custom property on the game root. This preserves same-origin `/static/hearthfront/` delivery without passing public URLs through React's CSS module resolver. Image components use the same manifest and public assets.

Read [the preserved art direction](hearthfront-art-direction.md) before replacing artwork. Keep character definition IDs, starter flags, rarity, card balance, and edition IDs stable. The legacy IDs for renamed characters remain part of saved battle and card compatibility.

Sound uses the four supplied elemental attack recordings. The sound toggle, browser activation handling, reduced-motion behavior, and cancellation on mute, navigation, hidden tabs, or skipped replays are retained. Finished battle reviews remain silent. No soundtrack or synthesized musical feedback is added.

Run `npm run test:hearthfront` after asset or presentation changes. The inherited tests check responsive asset integrity and dimensions, edition artwork, attack playback, replay timing, and presentation cleanup.
