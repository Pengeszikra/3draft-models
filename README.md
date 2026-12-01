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

## Adding a model

Put the `.3draft` file in, add its line to `index.json`, push. GitHub Pages serves it within a minute or two, with `Access-Control-Allow-Origin: *`, so any page can fetch it.

## License

MIT © 2026 Vívó Péter, except:

- `pomaz-csobanka-drive.3draft` and `pomaz-csobanka-domborzat-drive.3draft` (the same with the terrain's relief, 337 tiles, 560k faces): map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) (its `metadata` names the source). A real-scale (metres) stress test: 7.4 × 5 km of Pomáz and Csobánka, 314 tiles, 273k faces.
