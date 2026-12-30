// Every direction for the site: the original from main plus seven new ones.
// `/` lists them all; delete the ones that lose.
export const variants = [
	{
		id: 'original',
		path: 'original',
		letter: '0',
		name: 'The original',
		line: 'The site as it stands on main: five full-screen rooms, harp strings in the hero and a 3D bust. Nothing changed, so there is something to measure the others against.',
		tryIt: 'Scroll through the five rooms.'
	},
	{
		id: 'a',
		path: 'variant-a',
		letter: 'A',
		name: 'The pinned poster',
		line: 'His name holds the top of the page while the covers of his singles slide through one frame beneath it. The most direct answer to who King E is.',
		tryIt: 'Scroll the first screen, then play any row of the list.'
	},
	{
		id: 'b',
		path: 'variant-b',
		letter: 'B',
		name: 'Koramangala drive',
		line: 'Koramangala in 3D, built from the real street map. Every single is a hoarding beside the road, and the one you drive past comes on the radio.',
		tryIt: 'Start driving, then switch on Daytime.'
	},
	{
		id: 'c',
		path: 'variant-c',
		letter: 'C',
		name: 'KE-27',
		line: 'The site as an instrument. Twenty-eight pads with a single on each, wired to your keyboard, and a screen that moves to whatever is playing.',
		tryIt: 'Play the top row with the keys 1 to 7.'
	},
	{
		id: 'd',
		path: 'variant-d',
		letter: 'D',
		name: 'The King E Record',
		line: 'A newspaper. The latest single is front-page news, the back catalogue is the listings, and every line of it plays.',
		tryIt: 'Press play on any line of the listings.'
	},
	{
		id: 'e',
		path: 'variant-e',
		letter: 'E',
		name: 'King E OS',
		line: 'A desktop. Music, videos, photos and his story are apps in windows you can drag, resize and stack.',
		tryIt: 'Open two apps and put them side by side.'
	},
	{
		id: 'f',
		path: 'variant-f',
		letter: 'F',
		name: 'King E FM',
		line: 'A radio whose dial is a calendar. Tune through three years of releases by the day each one came out.',
		tryIt: 'Drag the dial, or use the arrow keys.'
	},
	{
		id: 'g',
		path: 'variant-g',
		letter: 'G',
		name: 'Live in Bengaluru',
		line: 'A concert in 3D. King E on a festival stage at night, a few thousand people jumping to the beat of whichever single is playing, and five cameras to watch it from.',
		tryIt: 'Start the show, then press Make some noise.'
	}
] as const;

export type VariantId = (typeof variants)[number]['id'];
