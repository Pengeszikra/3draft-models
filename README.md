# 3draft-models

The shared model library of [3Draft](https://github.com/Pengeszikra/3Draft), [Spider Paint](https://github.com/Pengeszikra/spider-paint), [spi3der](https://github.com/Pengeszikra/spi3der) and the Rust ports ([spi3derr](https://github.com/Pengeszikra/spi3derr), [ThreeDrraft](https://github.com/Pengeszikra/3Drraft)).

The programs themselves keep only `globe.3draft` (the basic test scene) and `deepsky.3draft` (the universe anyone can try). Every other model lives here and is loaded from

```
https://pengeszikra.github.io/3draft-models/
```

## Files

- Every model is one JSON file with the extension **`.3draft`**. What it is comes from its `format` field, not from the name:
  - `3draft-scene`: a scene (`name.3draft`)
  - `3draft-game`: a game (`name-game.3draft`)
  - `3draft-sky`: a sky catalogue (`name-sky.3draft`, see sky.md in Spider Paint)
  - `spider-build-tutorial`: a story, a Spider Build v2 recording (`name-story.3draft`)
- `modular-characters/`: the ready-made modular characters and module sheets (`.3draft`), with their SVG previews.
- `authoring/`: the working files the LARK–4 / LARK–4C stories were made from (journal, verification data, tutorial pages). They are kept for the record; the programs do not load them.

File names are English and have no spaces (`seaside-cafe.3draft`): the name is also the address, `?scene=seaside-cafe`. The file's own `name` is the same; the readable English text goes into the `label` in `index.json`.

Renaming a model: add its old name to `aliases.json` (`"old": "new"`). The index then carries it as `aliases`, `?scene=old` still opens in Spider Paint, and the published site also serves `old.3draft`; the scene lists show only the new name.

## The catalogue: `index.json`

```json
{
  "format": "3draft-models", "version": 1,
  "base": "https://pengeszikra.github.io/3draft-models/",
  "scenes": [
    { "value": "lark-4", "label": "LARK–4C — crew and cargo lander", "file": "lark-4.3draft", "kind": "scene", "bytes": 512345 },
    { "value": "story:lark-4", "label": "Story: LARK–4C lander build (746 steps)", "file": "lark-4-story.3draft", "kind": "story", "group": "stories" }
  ]
}
```

`value` is the name the programs use (`story:…`, `game:…`, `sky:…` prefixes as in their scene lists), `file` is relative to `base`.

## Adding, changing, removing models

```
git clone https://github.com/Pengeszikra/3draft-models.git    (once)
cd 3draft-models
# … copy in, overwrite, rename, delete .3draft files, folders included …
npm run release
```

`npm run release` (Node 18+, no dependencies) does all of it:

1. pulls what is new on GitHub (your changes are kept);
2. rebuilds `index.json` from the files: a file already listed keeps its `label` and `group`; a new one gets its label from the file's `name` / `title` / `metadata.title`, its `kind` from its `format`, its `value` by the rules above, and the folder it is in becomes its group. Every line also gets the file's own `version`, so the programs can tell the old formats from the new ones when the format changes;
3. puts every file over 95 MB into Git LFS;
4. commits (`models: + new · − removed · ~ changed`, or your own text: `npm run release -- -m "…"`) and pushes.

GitHub Pages then serves it in a minute or two, with `Access-Control-Allow-Origin: *`, so any page can fetch it.

Other commands: `npm run index` only rewrites `index.json`; `npm run check` tells whether `index.json` matches the files; `npm run release -- --dry` only tells what a release would do; `--no-push` commits without pushing. To change a label or group by hand, edit `index.json`: the release keeps it.

A release stops, and changes nothing, when a `.3draft` file is not valid JSON, has an unknown `format`, or two files would get the same `value`.

## Big files

- GitHub refuses a plain git file over 100 MB, so the release puts every model over 95 MB into **Git LFS** (up to 2 GB a file). It needs `git-lfs` installed once (macOS: `brew install git-lfs`, Debian/Ubuntu: `apt install git-lfs`, Windows: it comes with Git for Windows), then `git lfs install`.
- The free plan gives 10 GB of LFS storage and 10 GB of LFS download a month; the Pages workflow caches the LFS files, so a deploy downloads only the new ones.
- The whole published site may be at most 1 GB (the release warns from 900 MB), and a deploy may take at most 10 minutes.
- Pages is built by `.github/workflows/pages.yml` (it checks out the LFS files as real files and checks `index.json`); GitHub's own branch build cannot serve LFS files. One-time setting: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## License

MIT © 2026 Vívó Péter, except:

- `pomaz-csobanka-terrain-drive.3draft`: map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) (its `metadata` names the source). A real-scale (metres) stress test: 7.4 × 5 km of Pomáz and Csobánka with the terrain's relief, 337 tiles, 560k faces.
