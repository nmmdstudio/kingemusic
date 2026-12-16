# kingemusic

Rapper's portfolio built with [SvelteKit](https://kit.svelte.dev) (Svelte 5), [Tailwind CSS v4](https://tailwindcss.com), and [Bun](https://bun.sh).

## Developing

Install dependencies and start the development server:

```sh
bun install
bun run dev
```

Open [http://localhost:5173](http://localhost:5173) with your browser to see the result. The page auto-updates as you edit the files.

## Building

To create a production version of the app:

```sh
bun run build
```

You can preview the production build with `bun run preview`.

> The app uses `@sveltejs/adapter-auto`, which picks the appropriate adapter for
> your environment (Vercel, Netlify, Cloudflare Pages, etc.) at build time. If
> you deploy to a platform it doesn't recognize, install and configure the
> matching SvelteKit adapter as a dev dependency.

## Checking and linting

Run type checking with `svelte-check`, and lint with ESLint:

```sh
bun run check
bun run lint
```

To run type checking in watch mode:

```sh
bun run check:watch
```
