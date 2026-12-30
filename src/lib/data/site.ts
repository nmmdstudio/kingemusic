import catalogJson from "./catalog.json";

export type Track = {
  slug: string;
  title: string;
  feat: string | null;
  released: string;
  year: number;
  seconds: number;
  duration: string;
  explicit: boolean;
  cover: string;
  preview: string | null;
  appleMusic: string;
};

export const catalog = catalogJson as Track[];

// The public address of the site, without a trailing slash (for example
// 'https://kingemusic.com'). Link previews on social apps need it to find the
// share image; leave it empty until the domain is settled.
export const siteUrl = "";

export const links = {
  spotify: "https://open.spotify.com/artist/79zDjjRFZL3KY2hc6FdbH3",
  appleMusic: "https://music.apple.com/us/artist/king-e/1643956015",
  youtube: "https://www.youtube.com/channel/UCaJ-70TD7SHYJK-5WDf5-rQ",
  instagram: "https://www.instagram.com/thekingeoff",
  facebook: "https://www.facebook.com/profile.php?id=100087492925941",
  // Add the booking address here (e.g. 'bookings@example.com') and the
  // contact card shows an email row automatically.
  email: "",
};

// The covers that pass through the pinned frame on the first screen, newest
// first. `ground` is a flat colour sampled from the artwork; `ink` is the
// title colour that reads on both the ground and the cover.
export const heroRun: { slug: string; ground: string; ink: string }[] = [
  { slug: "baby-gurl", ground: "#24160a", ink: "#ecebe6" },
  { slug: "war", ground: "#e39d97", ink: "#170b09" },
  { slug: "alarm-clocks", ground: "#00222b", ink: "#ecebe6" },
  { slug: "wish-the-best", ground: "#efc69e", ink: "#1b120a" },
  { slug: "south-indian-snoop", ground: "#ea8a1c", ink: "#150c03" },
  { slug: "raja-beta", ground: "#3d0507", ink: "#ecebe6" },
  { slug: "mi-amor", ground: "#2a97fb", ink: "#04111f" },
  { slug: "oh-mama", ground: "#171615", ink: "#ecebe6" },
];

export type Video = { id: string; title: string; note: string };

// Real uploads from King E's YouTube channel. Thumbnails are stored locally
// by scripts/sync-videos.mjs; the player loads only when a tile is opened.
export const videos: Video[] = [
  { id: "AjapezxzHCU", title: "Na Jaane Tu", note: "Official music video" },
  {
    id: "GeOk6-F4qqY",
    title: "WAR, with Alex Koshy",
    note: "Official visualizer",
  },
  { id: "0fR942di1r8", title: "Alarm Clocks", note: "Official audio" },
  {
    id: "WhbnixAoZ8c",
    title: "Oh Mama, with Alex Koshy",
    note: "Official music video",
  },
  { id: "WWL0klXoEt4", title: "Wish The Best", note: "Lyric video" },
  { id: "0ZGyf0zUIHc", title: "Main Bhi Hu Mast", note: "Official audio" },
  { id: "NKqvfJCboBU", title: "Indian Pro Boxing League", note: "Live set" },
  { id: "06vq3pIa3W0", title: "South Indian Snoop", note: "Lyric video" },
  { id: "GXN6CD1SjIk", title: "Tu Hi Na", note: "Lyric video" },
  { id: "FEBqS8kMwwo", title: "Urumadri", note: "Newest upload" },
  { id: "q0WiH8ptvYQ", title: "Lit Open Mic", note: "Live set" },
  { id: "HBLAUU3B8-E", title: "Mi Amor, live", note: "Live set" },
];

export const mission: {
  image: string;
  alt: string;
  lead: string;
  text: string;
}[] = [
  {
    image: "/images/events-card-4.webp",
    alt: "Portrait of King E on a red poster with a yellow halo behind his head",
    lead: "Every artist has a story.",
    text: "King E has a mission.",
  },
  {
    image: "/images/events-card-1.webp",
    alt: "King E rapping into a microphone with a crowd gathered around him",
    lead: "From Bengaluru, India",
    text: "King E makes music to heal people and to hand them some joy. The struggles, the stories and the strength it took to get through them all end up in the verses.",
  },
  {
    image: "/images/events-card-2.webp",
    alt: "King E on stage in front of a projection screen that reads Got one life",
    lead: "A voice for the push",
    text: "He writes for whoever needs to hear it today. Every verse carries the same belief: no dream is too big to chase.",
  },
  {
    image: "/images/events-card-3.webp",
    alt: "King E performing inside a boxing ring under stage lights",
    lead: "Come along",
    text: "Inspire and be inspired. The plan is to make the world a better place, one song at a time.",
  },
];

// Words every variant shares. Each one adds lines in its own voice on top.
export const first = catalog[catalog.length - 1];
export const latest = catalog[0];
export const copy = {
  what: "Rapper from Bengaluru",
  count: `${catalog.length} singles since ${first.year}`,
  pitch: `${catalog.length} singles since August ${first.year}, each one written to pick somebody up.`,
  previews:
    "Every single plays a 30-second preview here. The full songs are on Apple Music and Spotify.",
  booking:
    "Shows, features and press: message him on Instagram. It is the quickest way to reach him.",
  label: "E Clan Records",
  studio: "NMMD Studio",
};

export const socials: {
  key: keyof typeof links;
  name: string;
  does: string;
}[] = [
  { key: "instagram", name: "Instagram", does: "@thekingeoff" },
  { key: "youtube", name: "YouTube", does: "Watch" },
  { key: "spotify", name: "Spotify", does: "Listen" },
  { key: "appleMusic", name: "Apple Music", does: "Listen" },
  { key: "facebook", name: "Facebook", does: "Follow" },
];

export const youtubeEmbed = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
export const youtubeWatch = (id: string) =>
  `https://www.youtube.com/watch?v=${id}`;

export const trackBySlug = (slug: string) =>
  catalog.find((t) => t.slug === slug);

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${d} ${months[m - 1]} ${y}`;
}
