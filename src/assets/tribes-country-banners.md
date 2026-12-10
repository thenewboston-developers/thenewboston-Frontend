# Tribes country banners

The tournament overview uses the player's tournament `country_code` to choose a homeland scene. All fifteen playable countries have distinct artwork; guests, unsupported countries, and failed image downloads retain the original phase-aware landscape.

Generated with the built-in imagegen tool. Scenes share a miniature strategy-game style, with national landscapes, architecture and cloth colors. Country names and the precise SVG flag stay in the UI, never baked into the artwork.

## Delivery

- `public/tribes/country-banners/{code}.webp`: 1920 × 640 panorama.
- `public/tribes/country-banners/{code}-mobile.webp`: 840 × 960 portrait crop around the settlement.
- WebP quality 84, method 6. The browser requests only its selected country and viewport variant via `<picture>`; phones at 768px or below use the mobile crop.
- `CountryHero.tsx` uses `PUBLIC_URL`, eager loading and high fetch priority for this above-the-fold image. Country changes reset any failed download.
- Desktop art is approximately 177–272 KiB per country, mobile 131–183 KiB. No runtime generation, API changes, or background jobs are needed.
- The CSS scrim and dark controls preserve text contrast; the mobile banner reserves extra room for artwork and wraps its footer.

## Prompt set and export recipes

Each section records the final scene prompt, any corrective edit, and the mechanical export. Replace `source.png` or `SOURCE` with the generated image. Source PNGs are intentionally outside the repository.

### Brazil (BR)

```text
Built-in image_gen generation. Original: source.png

Use case: stylized-concept
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Make people feel proud and warmly connected to this country through its beautiful homeland, translated into polished strategy-game world artwork.
Style: premium stylized 3D miniature diorama, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, sophisticated cinematic game key art. Full-bleed environment with no visible base.
Composition: focal fortified settlement and iconic landscape between 55% and 85% of image width and in the middle vertical band. Left 40% is darker, calm atmospheric landscape with very little detail, leaving clear room for white UI title and tagline. Keep the main settlement readable in a portrait crop centered around 72% of image width. Natural wide establishing view, not a flat map.
Lighting: epic golden dawn, soft warm rim light, luminous landscape, gentle atmospheric depth, welcoming, proud and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, violence or caricatures. Country-color pennants are game decoration, not exact national flags.
Scene: Brazil: lush tropical rainforest, bright blue coastal bay and dramatic Sugarloaf-like granite peaks, warm timber-and-stone fortified village with red tile roofs and green/gold/blue cloth pennants.

Exports:
Desktop: cwebp -q 84 -m 6 -resize 1920 0 SOURCE -o br.webp
Mobile: cwebp -q 84 -m 6 -crop 1246 0 634 724 -resize 840 960 SOURCE -o br-mobile.webp
```

### Canada (CA)

```text
Mode: built-in image_gen
Source: source.png

Original generation prompt:
Use case: stylized-concept.
Asset type: responsive country homeland banner for the Tribes strategy game.
Style: premium stylized 3D miniature strategy-game diorama, tactile stone and timber architecture, woven fabric pennants, lush detailed scenery, rich restrained colors, beautiful handcrafted game artwork. Epic warm dawn, proud, hopeful, inviting homeland.
Composition: one continuous panoramic landscape, 2400x800 canvas, 3:1 aspect ratio. Place the focal fortified settlement and country landmarks between 55% and 85% of the width, inside the central vertical band, so a portrait crop of the right-center still shows the country identity. Left 40% is calmer darker atmospheric landscape, with low detail and ample clean breathing room for later white UI overlay. Full-bleed artwork, no border or collage.
Constraints: no words, lettering, UI, logos, watermarks, modern technology, people, weapons, or combat. No text rendered into the image.
Scene/backdrop: Canada homeland: brilliant turquoise alpine lake surrounded by majestic Canadian Rocky Mountain peaks, deep pine forests and crimson autumn maple foliage. A welcoming fortified timber village on the right-center lakeshore, red and white cloth pennants with small subtle maple-leaf motifs. Broad tranquil water and forest mist on the left. Warm dawn light touches the peaks and village, conveying belonging, resilience, and natural grandeur.

Export:
Desktop: cwebp -q 84 -m 6 -resize 1920 0 source.png -o ca.webp
Mobile: cwebp -q 84 -m 6 -crop 1330 0 634 724 -resize 840 960 source.png -o ca-mobile.webp
```

### China (CN)

```text
Tribes CN banner

Generated with the built-in image_gen tool.
Source PNG: source.png
Original dimensions: 2172 x 724
Desktop export: cwebp -q 84 -m 6 -resize 1920 640 source.png -o cn.webp
Mobile export: cwebp -q 84 -m 6 -crop 1390 0 634 724 -resize 840 960 source.png -o cn-mobile.webp
The mobile export is a mechanical crop around the main fortress. No artwork was redrawn.

Exact generation prompt:

Use case: stylized-concept
Asset type: panoramic country hero banner for the Tribes multiplayer strategy game, a single full-bleed scene, 3:1 wide landscape 2400 x 800 pixels.
Primary request: Create a beautiful proud homeland scene for China, matching a cohesive collection of premium miniature strategy-game key art.
Scene/backdrop: A Chinese stone mountain fortress with graceful curved dark tile roofs and warm wooden gates, a beautiful tiered courtyard village and a Great Wall inspired defensive wall winding across distant misty green mountain ridges. Red and gold cloth pennants on the battlements, a few golden-leaf trees. Recognizably Chinese landscape and architectural craftsmanship.
Style/medium: sophisticated handcrafted stylized 3D diorama, tactile stone, timber, grass and fabric, crisp charming architectural detail, premium game environment art with natural cinematic atmosphere. Grounded medieval-inspired economy-building world, no magic.
Composition/framing: panoramic landscape. Put the main fortress and country's strongest recognizable landmark between 55% and 85% of image width, in the central vertical band. The LEFT 40% must remain calm, darker atmospheric distant landscape for overlaid white website heading and controls. Landscape remains coherent and beautiful across the width. Main structures comfortably within the frame, so a portrait crop of the right side still shows the proud settlement. Broad landscape, not extreme overhead view. No visible diorama base, border or frame.
Lighting/mood: epic warm golden dawn with soft mist, inviting, optimistic, a sense of belonging and shared purpose. Strong readable silhouettes.
Color palette: rich luminous natural colors, deep pine and forest green shadows, warm timber and stone, honey gold sunlight. Country-color cloth provides restrained accents.
Constraints: no words, letters, titles, logos, watermarks, interface elements, modern technology, giant battle scenes or people. Do not make a collage. One continuous landscape.
```

### Germany (DE)

```text
Built-in image_gen generation. Original: source.png

Use case: stylized-concept
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Make people feel proud and warmly connected to this country through its beautiful homeland, translated into polished strategy-game world artwork.
Style: premium stylized 3D miniature diorama, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, sophisticated cinematic game key art. Full-bleed environment with no visible base.
Composition: focal fortified settlement and iconic landscape between 55% and 85% of image width and in the middle vertical band. Left 40% is darker, calm atmospheric landscape with very little detail, leaving clear room for white UI title and tagline. Keep the main settlement readable in a portrait crop centered around 72% of image width. Natural wide establishing view, not a flat map.
Lighting: epic golden dawn, soft warm rim light, luminous landscape, gentle atmospheric depth, welcoming, proud and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, violence or caricatures. Country-color pennants are game decoration, not exact national flags.
Scene: Germany: the winding Rhine river valley, forests and stepped vineyards, proud hilltop medieval stone castle with warm slate-roof towers and a compact half-timber village below, black/red/gold cloth pennants.

Exports:
Desktop: cwebp -q 84 -m 6 -resize 1920 0 SOURCE -o de.webp
Mobile: cwebp -q 84 -m 6 -crop 1330 0 634 724 -resize 840 960 SOURCE -o de-mobile.webp
```

### United Kingdom (GB)

```text
Mode: built-in image_gen
Source: source.png

Original generation prompt:
Use case: stylized-concept.
Asset type: responsive country homeland banner for the Tribes strategy game.
Style: premium stylized 3D miniature strategy-game diorama, tactile stone and timber architecture, woven fabric pennants, lush detailed scenery, rich restrained colors, beautiful handcrafted game artwork. Epic warm dawn, proud, hopeful, inviting homeland.
Composition: one continuous panoramic landscape, 2400x800 canvas, 3:1 aspect ratio. Place the focal fortified settlement and country landmarks between 55% and 85% of the width, inside the central vertical band, so a portrait crop of the right-center still shows the country identity. Left 40% is calmer darker atmospheric landscape, with low detail and ample clean breathing room for later white UI overlay. Full-bleed artwork, no border or collage.
Constraints: no words, lettering, UI, logos, watermarks, modern technology, people, weapons, or combat. No text rendered into the image.
Scene/backdrop: United Kingdom homeland: rolling emerald countryside with ancient winding stone walls, a proud medieval stone castle and clustered village on the right-center hill, white coastal cliffs and a calm sea in the distance. Red, white, and navy cloth pennants fly from the castle towers. Atmospheric green meadow and misty valley on the left. Warm dawn light on the stonework, conveying history, belonging, and quiet strength.

Correction input: source.png
Correction prompt:
Use case: precise-object-edit. This image is the edit target, a United Kingdom homeland game banner. Correct ONLY the large flying flag at the top of the tallest central castle tower: replace its incorrect horizontal blue-white-red tricolor with an unmistakable United Kingdom Union Flag / Union Jack, with dark blue field and white-bordered red upright and diagonal crosses. Preserve the exact position, fabric folds, flagpole, scale, and dawn lighting. Preserve ALL other artwork exactly: the small single-color red and navy pennants, entire castle, green countryside, village, white cliffs, sea, lighting, composition and panorama dimensions. No added text or UI.

Export:
Desktop: cwebp -q 84 -m 6 -resize 1920 0 source.png -o gb.webp
Mobile: cwebp -q 84 -m 6 -crop 1230 0 634 724 -resize 840 960 source.png -o gb-mobile.webp
```

### India (IN)

```text
Tribes IN banner

Generated with the built-in image_gen tool.
Source PNG: source.png
Original dimensions: 2172 x 724
Desktop export: cwebp -q 84 -m 6 -resize 1920 640 source.png -o in.webp
Mobile export: cwebp -q 84 -m 6 -crop 1260 0 634 724 -resize 840 960 source.png -o in-mobile.webp
The mobile export is a mechanical crop around the main fortress. No artwork was redrawn.

Exact generation prompt:

Use case: stylized-concept
Asset type: panoramic country hero banner for the Tribes multiplayer strategy game, a single full-bleed scene, 3:1 wide landscape 2400 x 800 pixels.
Primary request: Create a beautiful proud homeland scene for India, matching a cohesive collection of premium miniature strategy-game key art.
Scene/backdrop: An Indian sandstone hill fort with rounded bastions and graceful chhatri pavilions, a fortified village of warm terracotta roofs, beautiful geometric stepwell terraces, green fields and distant snow-tipped Himalayan peaks. Cloth pennants in saffron, ivory and green on the battlements. Rich Indian architectural details, celebratory and welcoming.
Style/medium: sophisticated handcrafted stylized 3D diorama, tactile stone, timber, grass and fabric, crisp charming architectural detail, premium game environment art with natural cinematic atmosphere. Grounded medieval-inspired economy-building world, no magic.
Composition/framing: panoramic landscape. Put the main fortress and country's strongest recognizable landmark between 55% and 85% of image width, in the central vertical band. The LEFT 40% must remain calm, darker atmospheric distant landscape for overlaid white website heading and controls. Landscape remains coherent and beautiful across the width. Main structures comfortably within the frame, so a portrait crop of the right side still shows the proud settlement. Broad landscape, not extreme overhead view. No visible diorama base, border or frame.
Lighting/mood: epic warm golden dawn with soft mist, inviting, optimistic, a sense of belonging and shared purpose. Strong readable silhouettes.
Color palette: rich luminous natural colors, deep pine and forest green shadows, warm timber and stone, honey gold sunlight. Country-color cloth provides restrained accents.
Constraints: no words, letters, titles, logos, watermarks, interface elements, modern technology, giant battle scenes or people. Do not make a collage. One continuous landscape.


Final correction:
Source PNG: source.png
Same desktop/mobile export settings were applied to this corrected image.

Use case: precise-object-edit
Asset type: Tribes India country banner, panoramic 2172 x 724.
Input image: edit target.
Primary request: Correct the Indian flags: add a navy-blue Ashoka Chakra wheel with 24 fine spokes centered in the WHITE middle band on EVERY rectangular Indian flag, especially the largest prominent flag near the top. Keep saffron on top, white middle, green bottom. The flags should read as the national flag of India, adapted naturally to each existing waving cloth. Vertical decorative long pennants can stay simple saffron/white/green fabric.
Constraints: Preserve absolutely all architecture, landscape, composition, lighting, colors, texture and framing. Change only the central navy blue wheel on the rectangular flags. Do not add words, logos, borders or watermarks. Keep original 3:1 panoramic aspect ratio.
```

### Nigeria (NG)

```text
Built-in image_gen generation. Original: source.png

Use case: stylized-concept
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Make people feel proud and warmly connected to this country through its beautiful homeland, translated into polished strategy-game world artwork.
Style: premium stylized 3D miniature diorama, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, sophisticated cinematic game key art. Full-bleed environment with no visible base.
Composition: focal fortified settlement and iconic landscape between 55% and 85% of image width and in the middle vertical band. Left 40% is darker, calm atmospheric landscape with very little detail, leaving clear room for white UI title and tagline. Keep the main settlement readable in a portrait crop centered around 72% of image width. Natural wide establishing view, not a flat map.
Lighting: epic golden dawn, soft warm rim light, luminous landscape, gentle atmospheric depth, welcoming, proud and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, violence or caricatures. Country-color pennants are game decoration, not exact national flags.
Scene: Nigeria: proud terracotta-and-stone walled town inspired by historic Nigerian architecture, beautifully sculpted gateways and carved timber doors, lush savanna beside a wide blue river and distant Zuma-like granite monolith, green/white cloth pennants. Respectful, sophisticated architectural interpretation.

Exports:
Desktop: cwebp -q 84 -m 6 -resize 1920 0 SOURCE -o ng.webp
Mobile: cwebp -q 84 -m 6 -crop 1130 0 634 724 -resize 840 960 SOURCE -o ng-mobile.webp
```

### Philippines (PH)

```text
Tribes PH banner

Generated with the built-in image_gen tool.
Source PNG: source.png
Original dimensions: 2172 x 724
Desktop export: cwebp -q 84 -m 6 -resize 1920 640 source.png -o ph.webp
Mobile export: cwebp -q 84 -m 6 -crop 1330 0 634 724 -resize 840 960 source.png -o ph-mobile.webp
The mobile export is a mechanical crop around the main fortress. No artwork was redrawn.

Exact generation prompt:

Use case: stylized-concept
Asset type: panoramic country hero banner for the Tribes multiplayer strategy game, a single full-bleed scene, 3:1 wide landscape 2400 x 800 pixels.
Primary request: Create a beautiful proud homeland scene for the Philippines, matching a cohesive collection of premium miniature strategy-game key art.
Scene/backdrop: A Philippines coastal timber fortress and welcoming village of pitched nipa roofs, turquoise coves and an archipelago of lush limestone karst islands in the distance. Small wooden outrigger boats by a village jetty, palms, rich tropical plants. Bright blue, red, white and gold cloth pennants rise above the coastal walls. Recognizable Philippine island beauty and seafaring pride.
Style/medium: sophisticated handcrafted stylized 3D diorama, tactile stone, timber, grass and fabric, crisp charming architectural detail, premium game environment art with natural cinematic atmosphere. Grounded medieval-inspired economy-building world, no magic.
Composition/framing: panoramic landscape. Put the main fortress and country's strongest recognizable landmark between 55% and 85% of image width, in the central vertical band. The LEFT 40% must remain calm, darker atmospheric distant landscape for overlaid white website heading and controls. Landscape remains coherent and beautiful across the width. Main structures comfortably within the frame, so a portrait crop of the right side still shows the proud settlement. Broad landscape, not extreme overhead view. No visible diorama base, border or frame.
Lighting/mood: epic warm golden dawn with soft mist, inviting, optimistic, a sense of belonging and shared purpose. Strong readable silhouettes.
Color palette: rich luminous natural colors, deep pine and forest green shadows, warm timber and stone, honey gold sunlight. Country-color cloth provides restrained accents.
Constraints: no words, letters, titles, logos, watermarks, interface elements, modern technology, giant battle scenes or people. Do not make a collage. One continuous landscape.
```

### United States (US)

```text
Mode: built-in image_gen
Source: source.png

Original generation prompt:
Use case: stylized-concept.
Asset type: responsive country homeland banner for the Tribes strategy game.
Style: premium stylized 3D miniature strategy-game diorama, tactile stone and timber architecture, woven fabric pennants, lush detailed scenery, rich restrained colors, beautiful handcrafted game artwork. Epic warm dawn, proud, hopeful, inviting homeland.
Composition: one continuous panoramic landscape, 2400x800 canvas, 3:1 aspect ratio. Place the focal fortified settlement and country landmarks between 55% and 85% of the width, inside the central vertical band, so a portrait crop of the right-center still shows the country identity. Left 40% is calmer darker atmospheric landscape, with low detail and ample clean breathing room for later white UI overlay. Full-bleed artwork, no border or collage.
Constraints: no words, lettering, UI, logos, watermarks, modern technology, people, weapons, or combat. No text rendered into the image.
Scene/backdrop: United States homeland: majestic western red-rock valley transitioning to pine-covered Rocky Mountain peaks. A proud frontier timber-and-stone fort stands on a rocky terrace right of center, with red-white-blue cloth pennants and a tasteful carved eagle above its gate. A winding river crosses the broad landscape; warm light catches the fort and peaks. Natural grandeur, independence, and shared purpose.

Correction input: source.png
Correction prompt:
Use case: precise-object-edit. This image is the edit target, an American homeland game banner. Correct ONLY the two flying flags above the two wooden watchtowers: replace the incorrect horizontal blue-white-red tricolor flags with unmistakable United States Stars and Stripes flags, with red and white horizontal stripes and a navy blue upper-hoist canton containing small white stars. Preserve the exact positions, cloth folds, flagpoles, scale, and dawn lighting. Preserve ALL other artwork exactly: the eagle carving above the gate, draped red-white-blue bunting along walls, timber fort, mountains, red-rock valley, lighting, composition and panorama dimensions. No added text or UI.

Export:
Desktop: cwebp -q 84 -m 6 -resize 1920 0 source.png -o us.webp
Mobile: cwebp -q 84 -m 6 -crop 1380 0 634 724 -resize 840 960 source.png -o us-mobile.webp
```

### Venezuela (VE)

```text
Built-in image_gen generation. Original: source.png

Use case: stylized-concept
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Make people feel proud and warmly connected to this country through its beautiful homeland, translated into polished strategy-game world artwork.
Style: premium stylized 3D miniature diorama, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, sophisticated cinematic game key art. Full-bleed environment with no visible base.
Composition: focal fortified settlement and iconic landscape between 55% and 85% of image width and in the middle vertical band. Left 40% is darker, calm atmospheric landscape with very little detail, leaving clear room for white UI title and tagline. Keep the main settlement readable in a portrait crop centered around 72% of image width. Natural wide establishing view, not a flat map.
Lighting: epic golden dawn, soft warm rim light, luminous landscape, gentle atmospheric depth, welcoming, proud and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, violence or caricatures. Country-color pennants are game decoration, not exact national flags.
Scene: Venezuela: majestic tepui tabletop mountains and a towering Angel Falls-inspired waterfall, lush tropical river valley with a warm timber-and-stone fortified settlement and yellow/blue/red cloth pennants.

Exports:
Desktop: cwebp -q 84 -m 6 -resize 1920 640 SOURCE -o ve.webp
Mobile: cwebp -q 84 -m 6 -crop 1330 0 634 724 -resize 840 960 SOURCE -o ve-mobile.webp


Cloth correction source: source.png

Use case: precise-object-edit
Edit target: the supplied Venezuela strategy-game panorama.
Change ONLY the cloth decorations. The long hanging swallowtail banners on the fortress currently have blue/yellow/red vertical panels, which can resemble another country. Replace every hanging banner with solid rich golden yellow cloth with a narrow royal-blue and red trim at its lower forked edge, never three vertical stripes. On the flags flying from towers, retain the yellow top band, blue middle band, red bottom band; add a subtle arc of eight small white stars to the blue middle band on the largest flying flag, consistent with Venezuela.
Preserve the entire environment, composition, framing, beautiful tepui mountains, waterfall, river, settlement, architecture, lighting, textures, dark left copy space, image dimensions and color grading exactly. No text, UI, watermark or new objects.
```

### Egypt (EG)

Generated with the built-in imagegen tool on December 10, 2026. Source: `exec-7c07819e-1bb3-4bf7-8adf-b759f8470876.png` (2172 × 724), retained outside the repository.

```text
Use case: stylized-concept.
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Create a beautiful welcoming homeland scene matching a cohesive premium miniature strategy-game artwork collection.
Style: sophisticated stylized 3D miniature environment, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, cinematic game key art. Full-bleed environment with no visible base.
Composition: Put the focal historic settlement between 58% and 85% of image width, around 72% horizontally, fully within the central vertical band. LEFT 40% is darker, calm atmospheric landscape with low detail, leaving clear room for white UI title and controls. Main settlement must remain readable in a narrow portrait crop centered at 72%. Natural wide establishing view, not a flat map.
Lighting: warm golden dawn, soft light, luminous landscape, gentle atmospheric depth, welcoming and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, weapons, violence, political borders or caricatures. Use only small single-color cloth pennants as game decoration, never exact national flags. One continuous coherent landscape.
Scene/backdrop: Egypt: a beautiful historic sandstone river village beside the broad turquoise Nile, elegant timber boats with simple white lateen sails, palms and lush cultivated banks meeting warm golden desert, distant pyramids in atmospheric haze. A welcoming sandstone gate and courtyard settlement with flat roofs and carved stone details on the right-center riverbank. Red, white, black and gold single-color cloth pennants. Peaceful warm golden dawn and rich contrasting green riverbanks.
```

Mechanical exports, with no artwork redrawn:

```bash
cwebp -q 84 -m 6 -resize 1920 640 SOURCE -o eg.webp
cwebp -q 84 -m 6 -crop 1296 0 634 724 -resize 840 960 SOURCE -o eg-mobile.webp
```

### Israel (IL)

Generated with the built-in imagegen tool on December 10, 2026. Source: `exec-b6d07cde-7e61-4be0-8d3d-06f168c702ca.png` (2172 × 724), retained outside the repository.

```text
Use case: stylized-concept.
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Create a beautiful welcoming homeland scene matching a cohesive premium miniature strategy-game artwork collection.
Style: sophisticated stylized 3D miniature environment, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, cinematic game key art. Full-bleed environment with no visible base.
Composition: Put the focal historic settlement between 58% and 85% of image width, around 72% horizontally, fully within the central vertical band. LEFT 40% is darker, calm atmospheric landscape with low detail, leaving clear room for white UI title and controls. Main settlement must remain readable in a narrow portrait crop centered at 72%. Natural wide establishing view, not a flat map.
Lighting: warm golden dawn, soft light, luminous landscape, gentle atmospheric depth, welcoming and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, weapons, violence, political borders or caricatures. Use only small single-color cloth pennants as game decoration, never exact national flags. One continuous coherent landscape.
Scene/backdrop: Israel: a welcoming historic pale limestone town beside a tranquil Mediterranean blue bay, warm stone courtyard homes, graceful arches, terraced gardens, olive and citrus trees, cypress silhouettes, an old hilltop stone watchtower. Blue and white single-color cloth pennants. Rich golden dawn and luminous blue water, respectful grounded architecture without religious monuments or disputed sites.
```

Mechanical exports, with no artwork redrawn:

```bash
cwebp -q 84 -m 6 -resize 1920 640 SOURCE -o il.webp
cwebp -q 84 -m 6 -crop 1432 0 634 724 -resize 840 960 SOURCE -o il-mobile.webp
```

### Palestine (PS)

Generated with the built-in imagegen tool on December 10, 2026. Source: `exec-79592226-3595-418d-982b-886733965e05.png` (2172 × 724), retained outside the repository.

```text
Use case: stylized-concept.
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Create a beautiful welcoming homeland scene matching a cohesive premium miniature strategy-game artwork collection.
Style: sophisticated stylized 3D miniature environment, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, cinematic game key art. Full-bleed environment with no visible base.
Composition: Put the focal historic settlement between 58% and 85% of image width, around 72% horizontally, fully within the central vertical band. LEFT 40% is darker, calm atmospheric landscape with low detail, leaving clear room for white UI title and controls. Main settlement must remain readable in a narrow portrait crop centered at 72%. Natural wide establishing view, not a flat map.
Lighting: warm golden dawn, soft light, luminous landscape, gentle atmospheric depth, welcoming and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, weapons, violence, political borders or caricatures. Use only small single-color cloth pennants as game decoration, never exact national flags. One continuous coherent landscape.
Scene/backdrop: Palestine: a beautiful historic Palestinian limestone hillside village among ancient terraced olive groves, fig trees and flowering almond trees, stone archways and a small welcoming market courtyard, warm pale sandstone houses, a traditional square stone watchtower. A green valley and soft layered hills. Restrained green, white, red and black single-color cloth pennants. Peaceful welcoming cultivated landscape, without modern barriers, disputed sites, war imagery or religious monuments.
```

Mechanical exports, with no artwork redrawn:

```bash
cwebp -q 84 -m 6 -resize 1920 640 SOURCE -o ps.webp
cwebp -q 84 -m 6 -crop 1408 0 634 724 -resize 840 960 SOURCE -o ps-mobile.webp
```

### Russia (RU)

Generated with the built-in imagegen tool on December 10, 2026. Source: `exec-ea02be2f-ec11-4993-ab35-a77d04b06f87.png` (2172 × 724), retained outside the repository.

```text
Use case: stylized-concept.
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Create a beautiful welcoming homeland scene matching a cohesive premium miniature strategy-game artwork collection.
Style: sophisticated stylized 3D miniature environment, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, cinematic game key art. Full-bleed environment with no visible base.
Composition: Put the focal historic settlement between 58% and 85% of image width, around 72% horizontally, fully within the central vertical band. LEFT 40% is darker, calm atmospheric landscape with low detail, leaving clear room for white UI title and controls. Main settlement must remain readable in a narrow portrait crop centered at 72%. Natural wide establishing view, not a flat map.
Lighting: warm golden dawn, soft light, luminous landscape, gentle atmospheric depth, welcoming and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, weapons, violence, political borders or caricatures. Use only small single-color cloth pennants as game decoration, never exact national flags. One continuous coherent landscape.
Scene/backdrop: Russia: a beautiful Russian wooden fortress-village beside a broad tranquil river amid white-barked birch groves and dark pine forest, carved timber houses, steep tent-roof watchtowers, distant small onion-domed historic structures, soft rolling hills in mist. White, deep blue and warm red single-color cloth pennants decorate the timber settlement. A richly green summertime landscape; no snow-covered war imagery.
```

Mechanical exports, with no artwork redrawn:

```bash
cwebp -q 84 -m 6 -resize 1920 640 SOURCE -o ru.webp
cwebp -q 84 -m 6 -crop 1376 0 634 724 -resize 840 960 SOURCE -o ru-mobile.webp
```

### Ukraine (UA)

Generated with the built-in imagegen tool on December 10, 2026. Source: `exec-23ff8a67-ad11-4baf-97d7-371bfb3e2549.png` (2172 × 724), retained outside the repository.

```text
Use case: stylized-concept.
Asset type: country-specific Tribes strategy game hero banner, ultrawide 3:1 panorama, 2400x800 pixels.
Primary request: Create a beautiful welcoming homeland scene matching a cohesive premium miniature strategy-game artwork collection.
Style: sophisticated stylized 3D miniature environment, tactile crafted stone, timber and woven fabric, richly detailed but clear silhouettes, coherent settlement scale, cinematic game key art. Full-bleed environment with no visible base.
Composition: Put the focal historic settlement between 58% and 85% of image width, around 72% horizontally, fully within the central vertical band. LEFT 40% is darker, calm atmospheric landscape with low detail, leaving clear room for white UI title and controls. Main settlement must remain readable in a narrow portrait crop centered at 72%. Natural wide establishing view, not a flat map.
Lighting: warm golden dawn, soft light, luminous landscape, gentle atmospheric depth, welcoming and optimistic.
Constraints: no text, letters, logos, watermark, frame, UI, modern technology, people, weapons, violence, political borders or caricatures. Use only small single-color cloth pennants as game decoration, never exact national flags. One continuous coherent landscape.
Scene/backdrop: Ukraine: lush rolling countryside with ripe golden wheat fields, small sunflower patches and a winding blue river, a welcoming historic timber-and-stone village with whitewashed houses and thatched roofs enclosed by a crafted wooden palisade, a tall traditional wooden tower on the right-center rise. Blue and golden yellow single-color cloth pennants. Peaceful rich farmland and distant gentle hills; no warfare or damage.
```

Mechanical exports, with no artwork redrawn:

```bash
cwebp -q 84 -m 6 -resize 1920 640 SOURCE -o ua.webp
cwebp -q 84 -m 6 -crop 1344 0 634 724 -resize 840 960 SOURCE -o ua-mobile.webp
```
