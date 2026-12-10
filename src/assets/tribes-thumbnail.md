# Tribes Games thumbnail

`src/assets/tribes-thumbnail.webp` is the 900 × 600 Games list artwork: a sunlit stone-and-timber hilltop settlement with an open gateway and golden banner overlooking a turquoise river valley. Warm stone, slate roofs, and a strong architectural silhouette make the settlement readable at card size. The quiet upper-left mountain area leaves room for the card badge.

Created with the built-in image generation tool at 1536 × 1024, then exported with `cwebp -q 86 -m 6 -resize 900 600`. The original PNG is kept outside the repository; the previous SVG illustration is retained.

## Generation prompt

```text
Use case: stylized-concept. Create premium illustrated key art for the game Tribes, a multiplayer medieval nation-building and economy strategy game. Asset: 3:2 landscape card, 1536x1024, artwork only. Art direction: richly painted realistic strategy-game concept art, tactile weathered stone and timber, vibrant emerald and teal landscape, warm sandstone, golden sunlight, crisp readable architectural silhouettes and controlled painterly detail. Show a thriving compact fortified hilltop settlement as ONE strong central subject: a handsome stone-and-timber great hall with steep blue slate roofs, a few lower red-roof homes, protective stone wall and open gate. A single tall golden cloth banner streams above the gate on the right. A sunlit path leads from the foreground through the gate. Nestled in a lush broad river valley with blue-green mountains and a winding turquoise river as a simple backdrop. Three-quarter elevated cinematic view, close enough that main hall and gate fill middle 65% of frame; convincing architectural scale and grounded earth. The feeling is discovery, prosperity, building a country together; luminous daylight, long warm shadows, rich depth and a strong light-dark focal hierarchy. Keep upper left 15% uncluttered dark teal mountain atmosphere for an overlaid UI badge. Fill the frame, no vignette, no frame, no text, no symbols, no logo, no watermark. No fantasy spires, no magic, no floating islands, no toys or plastic, no tiny army or busy crowd. Beautiful and immediately legible at 300px wide. Exactly one polished image.
```

## TNB branding

`src/assets/tnb-logo.svg` recreates the existing TNB currency mark from `thenewboston-Backend/media/images/tnb-logo.png` as a scalable red coin with its white chevron and long shadow clipped to the circular edge. This matches the circular treatment used by `CurrencyLogo` elsewhere in the app. Tribes uses it through the shared `ItemIcon` TNB entry so wallet links, inventory, marketplace, land prices, and guide graphics share the same branding.
