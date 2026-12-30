# kingemusic

The official site for **King E**, an artist from Bengaluru on E Clan Records, built by Nammade Studio with [SvelteKit](https://kit.svelte.dev) (Svelte 5), [Tailwind CSS v4](https://tailwindcss.com), [three.js](https://threejs.org) and [Bun](https://bun.sh).

The site is currently seven directions side by side, so one can be chosen. The home page (`/`) is a gallery of all of them, and every page has a small tab on its right edge for flipping between them.

| Route | Direction | What it is |
| --- | --- | --- |
| `/original/` | The original | The site as it stood on `main` before the redesign, kept untouched for comparison. |
| `/variant-a/` | The pinned poster | His name holds still while the covers of his singles pass through one frame; then a playable list, videos, the mission and a booking card. |
| `/variant-b/` | Night drive | A drivable 3D city. Every single is a billboard on the ring road; drive past one and it comes on the radio. Keyboard, touch pedals or autopilot. The drive-in, the rest stop and the milestone are places you can park at. |
| `/variant-c/` | KE-27 | The site as an instrument: 28 pads wired to the keyboard, a dot-matrix screen and a background that moves with the music and the cursor. |
| `/variant-d/` | The King E Record | A broadsheet on newsprint. The latest single is the lead story, the listings play, the editorial is his mission. |
| `/variant-e/` | King E OS | A desktop. Music, videos, photos and his story are apps in windows you can drag, resize and maximise. |
| `/variant-f/` | King E FM | A radio. The dial is a calendar of his releases; tune it and the picture takes its colours from the cover on air. |

All seven share one set of real content (`src/lib/data/`) and one audio player (`src/lib/player.svelte.ts`), so only one song plays at a time and a new release shows up everywhere.

## Choosing one

Each direction is self-contained: a route in `src/routes/<name>/` and, where it has parts, a folder in `src/lib/variants/<letter>/`. To keep one and drop the rest:

1. Move the chosen `+page.svelte` to `src/routes/+page.svelte` and remove its `<VariantSwitch />`.
2. Delete the other route folders and their folders under `src/lib/variants/`.
3. Delete `src/lib/variants.ts`, `src/lib/VariantSwitch.svelte` and `static/images/variants/`.
4. If the original goes, also delete `static/original/`, remove `lenis` from `package.json` and the `@theme` block at the top of `src/app.css`. If neither it nor Night drive stays, `three` can go too.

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
- **Add a booking email.** Set `links.email` in `src/lib/data/site.ts`; every direction then shows it beside the booking links.
- **Set the public address.** Set `siteUrl` in `src/lib/data/site.ts` so link previews on social apps can find the share image.
- **Bio and photographs.** Edit `mission` in `src/lib/data/site.ts`. Shared lines such as the booking note are in `copy` in the same file.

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
