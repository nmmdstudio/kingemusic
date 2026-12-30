# kingemusic

The official site for **King E**, a rapper from Bengaluru on E Clan Records. One page, built with [SvelteKit](https://kit.svelte.dev) (Svelte 5), [Tailwind CSS v4](https://tailwindcss.com) and [Bun](https://bun.sh).

## What is on the page

| Section | What it does |
| --- | --- |
| Hero | The name stays pinned while the covers of his singles pass through one frame. The button plays 30 seconds of the single in the frame. |
| Music | Every released single, newest first. Any row plays its preview; the cover on the left follows the row. |
| Videos | A draggable row of his YouTube videos. A video only loads from YouTube when it is opened. |
| The mission | His story, told beside his photographs. |
| Contact | A booking card with his profiles. |
| Footer | Where to listen and follow. |

Only one song plays at a time, anywhere on the page. The player bar at the bottom links to the full song.

## Developing

```sh
bun install
bun run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Updating the content

Everything editable lives in `src/lib/data/`.

- **A new single is out.** Run `bun run sync:catalog`. It reads his releases from the public iTunes lookup API, rewrites `src/lib/data/catalog.json` and saves the cover art to `static/images/covers/`. The song count on the page updates itself.
- **Change the covers in the hero.** Edit `heroRun` in `src/lib/data/site.ts`. Each entry is a song slug, a flat background colour taken from the cover, and the colour of the name on top of it.
- **Add or remove a video.** Edit `videos` in `src/lib/data/site.ts` (the id is the part after `v=` in the YouTube link), then run `bun run sync:videos` to save its thumbnail.
- **Add a booking email.** Set `links.email` in `src/lib/data/site.ts`; the contact card then shows an email row.
- **Set the public address.** Set `siteUrl` in `src/lib/data/site.ts` so link previews on social apps can find the share image.
- **Bio and photographs.** Edit `mission` in `src/lib/data/site.ts`.

Colours, type sizes and spacing are tokens at the top of `src/app.css`.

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
