# Tribes hero artwork

The generic tournament hero uses cinematic timber-settlement artwork consistent with the Games thumbnail and the other game heroes. Country-specific membership banners are unchanged. The shared scene keeps subtle active, final, and finished phase treatments without continuous background animation.

Created with the built-in imagegen tool. Source: `exec-bba1bb86-2df8-4e87-bbca-a05661a2fb82.png` (1672 × 941), retained outside the repository.

| Asset                                | Dimensions |   Bytes | Encoding                  |
| ------------------------------------ | ---------- | ------: | ------------------------- |
| `src/assets/tribes-hero.webp`        | 1672 × 941 | 335,256 | WebP quality 85, method 6 |
| `src/assets/tribes-hero-mobile.webp` | 960 × 541  | 103,602 | WebP quality 82, method 6 |

Exports use `cwebp` for encoding and resizing only. On phones the artwork occupies the lower 65% of the hero, with the village focused at 76% and a top fade behind the text. The listing omits the footer scrim needed by tournament status panels, keeping its foreground clear. Images are decorative and fetched with high priority.

## Generation prompt

```text
Use case: stylized-concept. Asset type: polished cinematic landscape hero artwork for the Tribes browser strategy game. Generate a wide 2048x1152 landscape. Scene: an inviting fortified timber village in a lush alpine valley at golden dawn. A handsome great hall of tactile weathered timber and stone with a steep shingled roof, open palisade gate, small watchtower, a few golden ochre cloth banners, a winding path, wheat and stacked logs. Pine forests and layered blue-green snow-tipped mountains in atmospheric mist. Style: sophisticated richly detailed realistic 3D game key art, tactile miniature-world craftsmanship, beautiful cinematic light like premium strategy game artwork. Composition for a website background: the complete settlement is grouped in the RIGHT half, centered near 73 percent horizontally and 58 percent vertically, roofs and flags fully inside the image, gate and path clearly visible. LEFT 40 percent is a quiet shaded deep evergreen forest and misty valley with little detail, darker than the settlement, to support white UI copy added later. Keep some calm dark pine space across the very top. Landscape environment fills the entire frame without a diorama base. Warm sunlight from the upper right catches roofs, grass and flag edges; subtle warm windows. Palette: deep pine #11302a, forest #17443a, moss green, natural brown timber, honey gold #e6aa3c, cool blue-green mountains. Welcoming, epic, luminous and natural, not gloomy. No text, words, letters, logos, watermark, UI, border, modern objects, people, fantasy creatures, castles, coins, vector shapes, cartoon illustration. Ensure a coherent buildable human-scale timber settlement with believable architecture.
```
