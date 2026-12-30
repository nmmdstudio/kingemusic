import adapterAuto from '@sveltejs/adapter-auto';
import adapterStatic from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// The site is fully prerendered. `bun run build` uses adapter-auto (Vercel,
// Netlify, Cloudflare...). `bun run build:static` writes a plain static copy
// to ./build that works from any folder, for previews and simple hosts.
const staticBuild = process.env.STATIC_BUILD === '1';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: staticBuild ? adapterStatic({ pages: 'build', assets: 'build' }) : adapterAuto(),
		paths: { relative: true }
	}
};

export default config;
