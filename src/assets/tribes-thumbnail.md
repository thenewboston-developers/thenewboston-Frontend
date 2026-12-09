# Tribes Games thumbnail

`src/assets/tribes-thumbnail.webp` is the 900 × 600 Games list artwork: a realistic timber great hall behind an open palisade gate and a golden banner, set in a forested mountain valley. One strong architectural focal point keeps the settlement recognizable at card size while natural materials and atmospheric lighting match the game.

Created with the built-in image generation tool at 1536 × 1024, then exported with `cwebp -q 86 -m 6 -resize 900 600`. The original PNG is kept outside the repository; the previous SVG illustration is retained.

## Generation prompt

```text
Use case: stylized-concept. Create a mature realistic medieval strategy-game card illustration for Tribes. Landscape 3:2. The visual mood is premium grounded historical PC strategy game environment art: weathered timber, natural stone, authentic cedar roofing, rich pine forest greens, soft golden evening light and atmospheric blue-green distant mountains. Simplify the COMPOSITION, not the realism or the materials. Show ONE recognizable timber fortified great hall and one open palisade gateway with a large golden cloth pennant, a few trees at the sides and a quiet field. Buildings grounded naturally in the earth. A clear silhouette and inviting entrance; close enough to read at 220 pixels wide. Architecture is plausible, realistic proportions and subtle weathering. Painterly realism, beautiful controlled cinematic lighting, detailed at focal point but broad calm background, like refined Age of Empires game key art. Eye-level slightly elevated three-quarter camera, NOT isometric, no cutout or floating platform. Main subject around middle and lower 70%, upper-left calm dark forest/mountain atmosphere reserved for UI badge. Limited scene, no crowd, no tiny villages, no overbusy epic panoramas. NO toy aesthetic, NO clay, NO plastic, NO tabletop miniature, NO cute cartoon, NO glossy molded rounded forms. No text, lettering, game title, logos, watermark, border. Exactly one image.
```

## TNB branding

`src/assets/tnb-logo.svg` recreates the existing TNB currency mark from `thenewboston-Backend/media/images/tnb-logo.png` as a scalable red coin with its white chevron and long shadow clipped to the circular edge. This matches the circular treatment used by `CurrencyLogo` elsewhere in the app. Tribes uses it through the shared `ItemIcon` TNB entry so wallet links, inventory, marketplace, land prices, and guide graphics share the same branding.
