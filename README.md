# kingemusic

The official site for **King E**, an artist from Bengaluru on E Clan Records, built by Nammade Studio with [SvelteKit](https://kit.svelte.dev) (Svelte 5), [Tailwind CSS v4](https://tailwindcss.com), [three.js](https://threejs.org) and [Bun](https://bun.sh).

The site is currently eight directions side by side, so one can be chosen. The home page (`/`) is a gallery of all of them, and every page has a small tab on its right edge for flipping between them.

| Route | Direction | What it is |
| --- | --- | --- |
| `/original/` | The original | The site as it stood on `main` before the redesign, kept untouched for comparison. |
| `/variant-a/` | The pinned poster | His name holds still while the covers of his singles pass through one frame; then a playable list, videos, the mission and a booking card. |
| `/variant-b/` | Koramangala drive | A drivable 3D model of Koramangala, Bengaluru, built from OpenStreetMap: real streets, real building footprints, trees, shopfronts, traffic, parked cars, pedestrians, day and night. The world is closed: a ring road and a compound wall run round the neighbourhood. Every single is a hoarding beside a five-kilometre lap, seven seconds apart at cruising speed; drive past one and it comes on the radio. Keyboard, touch pedals or autopilot. The drive-in, the rest stop and the milestone are places you can park at, and the milestone shows how far the visitor is from Bengaluru. |
| `/variant-c/` | KE-27 | The site as an instrument: 28 pads wired to the keyboard, a dot-matrix screen and a background that moves with the music and the cursor. |
| `/variant-d/` | The King E Record | A broadsheet on newsprint. The latest single is the lead story, the listings play, the editorial is his mission. |
| `/variant-e/` | King E OS | A desktop. Music, videos, photos and his story are apps in windows you can drag, resize and maximise. |
| `/variant-f/` | King E FM | A radio. The dial is a calendar of his releases; tune it and the picture takes its colours from the cover on air. |
| `/variant-g/` | Live in Bengaluru | A concert in 3D. A stylised King E performs on an open-air stage at night with a DJ behind him, and a crowd of a few thousand rigged characters dances to the beat of whichever single is playing. The beat is read from the song itself; the lights take their colour from its cover; the side screens show photographs from his real shows. Five cameras, cut by hand or automatically on the beat, and a button that makes the crowd cheer. |

All eight share one set of real content (`src/lib/data/`) and one audio player (`src/lib/player.svelte.ts`), so only one song plays at a time and a new release shows up everywhere.

## Choosing one

Each direction is self-contained: a route in `src/routes/<name>/` and, where it has parts, a folder in `src/lib/variants/<letter>/`. To keep one and drop the rest:

1. Move the chosen `+page.svelte` to `src/routes/+page.svelte` and remove its `<VariantSwitch />`.
2. Delete the other route folders and their folders under `src/lib/variants/`.
3. Delete `src/lib/variants.ts`, `src/lib/VariantSwitch.svelte` and `static/images/variants/`.
4. If the original goes, also delete `static/original/`, remove `lenis` from `package.json` and the `@theme` block at the top of `src/app.css`. `three` can go only if the original, the Koramangala drive and the concert all go. The concert borrows its sky, textures and finishing pass from `src/lib/variants/b/`, so keep `look.ts` and `models.ts` from there if G is the one that stays. If the drive goes, also delete `static/variant-b/` and `scripts/sync-city.mjs`.

## Developing

```sh
bun install
bun run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Updating the content

Everything editable lives in `src/lib/data/`.

- **A new single is out.** Run `bun run sync:catalog`. It reads his releases from the public iTunes lookup API, rewrites `src/lib/data/catalog.json` and saves the cover art to `static/images/covers/`. The song count on the page updates itself.
- **Change the covers in the hero of variant A.** Edit `heroRun` in `src/lib/data/site.ts`. Each entry is a song slug, a flat background colour taken from the cover, and the colour of the name on top of it.
- **Add or remove a video.** Edit `videos` in `src/lib/data/site.ts` (the id is the part after `v=` in the YouTube link), then run `bun run sync:videos` to save its thumbnail.
- **Rebuild the city in variant B.** Run `bun run sync:city`. It asks the Overpass API for the streets, buildings, parks and water of Koramangala, routes the lap and writes `static/variant-b/koramangala.json`. Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under the ODbL; the credit is shown on the drive and in its footer and has to stay. Building heights are estimated where the map has none, and the trees are planted by the page, not mapped.
- **Add a booking email.** Set `links.email` in `src/lib/data/site.ts`; every direction then shows it beside the booking links.
- **Set the public address.** Set `siteUrl` in `src/lib/data/site.ts` so link previews on social apps can find the share image.
- **Bio and photographs.** Edit `mission` in `src/lib/data/site.ts`. Shared lines such as the booking note are in `copy` in the same file.

- **3D models.** The cars, trees and people in variants B and G are free (CC0) models by [Kenney](https://kenney.nl/assets/car-kit) and [Quaternius](https://quaternius.com). `static/models/README.md` lists each one, where it came from and how `scripts/pack-models.mjs` prepares it. They add about 4 MB of static files; if both B and G go, delete `static/models/`, `scripts/pack-models.mjs` and `src/lib/variants/figures.ts`.

Variant B looks up roughly where a visitor is, from their IP address, to show their distance from Bengaluru on the milestone (`src/lib/variants/b/distance.ts`). The lookup goes from the visitor's browser to geojs.io, with ipapi.co as a fallback; only the distance and the place name are kept, for that browser session. If the lookup is blocked the milestone reads 0 km. Remove the call in `src/routes/variant-b/+page.svelte` if this is not wanted.

Each direction keeps its own colours and type at the top of its page or in its folder under `src/lib/variants/`.

## Building

```sh
bun run build          # adapter-auto: Vercel, Netlify, Cloudflare Pages...
bun run build:static   # plain static copy in ./build, works from any folder
```

The site is fully prerendered, so either output is static files.

## Checking and linting

```sh
bun run check
bun run lint
```
