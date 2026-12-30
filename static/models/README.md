# Models

Every model in this folder was made by somebody else and released into the public domain
([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). No credit is required; it is
given here, and in the footers of the pages that use them, because it is deserved.

| Folder | What | By | From |
| --- | --- | --- | --- |
| `cars/` | The car you drive in variant B (`sedan-sports`), and the traffic and parked cars around it | Kenney | [Car Kit](https://kenney.nl/assets/car-kit) |
| `nature/` | Five trees and two bushes beside the lap in variant B | Quaternius | [Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) |
| `people/` | Nine characters: the pedestrians in variant B; the crowd, King E and the DJ in variant G | Quaternius | [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html) and [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html), downloaded one character at a time from [Poly Pizza](https://poly.pizza/u/Quaternius) |

## What was done to them

`scripts/pack-models.mjs` turns the downloaded packs into these files: textures resized and saved
as WebP, positions quantised, animation clips removed, and, for the people, two lighter copies
made of each:

- `people/<name>.glb`: the full character, about 6,000 triangles. Only `hoodie` and `casual` are
  kept at this size; they are King E and the DJ.
- `people/<name>-lite.glb`: about 3,000 triangles, for the people near a camera.
- `people/<name>-far.glb`: about 600 triangles, for the back of the field.

The characters are not used as they come. `src/lib/variants/figures.ts` takes each apart into
head, body, legs and feet, which can be swapped between characters that share a skeleton, and
recoloured. The dancing in variant G is written by hand in `src/lib/variants/g/dances.ts`; none of
the packs' own animations are used.

## Rebuilding

The source packs are not in the repository. Download them from the links above, unzip them into
one folder as described at the top of `scripts/pack-models.mjs`, and run it.
