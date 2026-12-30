// How far the visitor is from Bengaluru, for the milestone at the end of the
// lap. The browser asks a public IP-location service where it roughly is
// (city level at best), works the distance out here and keeps only that, for
// the length of the visit. If the lookup is blocked or fails, the milestone
// simply stays at 0 km.

export type Away = { km: number; from: string };

const BENGALURU = { lat: 12.9716, lon: 77.5946 };
const KEY = 'kinge:away';

type Fix = { lat: number; lon: number; from: string };

const sources: { url: string; read(data: Record<string, unknown>): Fix | null }[] = [
	{
		url: 'https://get.geojs.io/v1/ip/geo.json',
		read: (d) => fix(d.latitude, d.longitude, d.city ?? d.region ?? d.country)
	},
	{
		url: 'https://ipapi.co/json/',
		read: (d) => fix(d.latitude, d.longitude, d.city ?? d.region ?? d.country_name)
	}
];

function fix(lat: unknown, lon: unknown, from: unknown): Fix | null {
	const a = Number(lat);
	const b = Number(lon);
	if (lat === undefined || lon === undefined || !Number.isFinite(a) || !Number.isFinite(b)) {
		return null;
	}
	return { lat: a, lon: b, from: typeof from === 'string' ? from : '' };
}

/** Great-circle distance in kilometres. */
export function kilometres(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
	const rad = Math.PI / 180;
	const dLat = (b.lat - a.lat) * rad;
	const dLon = (b.lon - a.lon) * rad;
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
	return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export async function distanceToBengaluru(): Promise<Away | null> {
	try {
		const saved = sessionStorage.getItem(KEY);
		if (saved) return JSON.parse(saved) as Away;
	} catch {
		// private windows may refuse storage; ask again instead
	}
	for (const source of sources) {
		try {
			const res = await fetch(source.url, { signal: AbortSignal.timeout(6000) });
			if (!res.ok) continue;
			const here = source.read((await res.json()) as Record<string, unknown>);
			if (!here) continue;
			const away = { km: Math.round(kilometres(here, BENGALURU)), from: here.from };
			try {
				sessionStorage.setItem(KEY, JSON.stringify(away));
			} catch {
				// fine: it is only a cache
			}
			return away;
		} catch {
			// blocked, offline or slow: try the next one
		}
	}
	return null;
}
