// Every direction for the site: the original from main plus six new ones.
// `/` lists them all; delete the ones that lose.
export const variants = [
  {
    id: "original",
    path: "original",
    letter: "0",
    name: "The original",
    line: "Where it started: five full-screen rooms, harp strings in the hero and a 3D bust. Untouched, for comparison.",
  },
  {
    id: "a",
    path: "variant-a",
    letter: "A",
    name: "The pinned poster",
    line: "A poster. His name holds still while the covers of his singles pass through one frame.",
  },
  {
    id: "b",
    path: "variant-b",
    letter: "B",
    name: "Night drive",
    line: "A road at night, in 3D. Every single is a lit billboard and scrolling is driving.",
  },
  {
    id: "c",
    path: "variant-c",
    letter: "C",
    name: "KE-27",
    line: "An instrument. Twenty-eight pads, a single on each, wired to your keyboard.",
  },
  {
    id: "d",
    path: "variant-d",
    letter: "D",
    name: "The King E Record",
    line: "A newspaper. The latest single is front-page news and every line of the listings plays.",
  },
  {
    id: "e",
    path: "variant-e",
    letter: "E",
    name: "King E OS",
    line: "A desktop. Music, videos, photos and his story are apps in windows you can drag around.",
  },
  {
    id: "f",
    path: "variant-f",
    letter: "F",
    name: "King E FM",
    line: "A radio. The dial is a calendar: tune through his releases by the day they came out.",
  },
] as const;

export type VariantId = (typeof variants)[number]["id"];
