# Roadmap

The full roadmap for the next `.3draft` format and the motion features lives in Spider-Paint: **[ROADMAP.md](https://github.com/Pengeszikra/Spider-Paint/blob/master/ROADMAP.md)**.

## 3draft-models' part

- **Phase 0:** conformance fixtures under `spec/fixtures/`: small edge cases (n-gon, empty object, large coordinate, unknown record type, every unit, every interpolation), each with its expected result, used by 3Draft and spi3derr alike.
- **Phase 1:** `npm run release` converts v1 files to v2 (JSON Lines, faces grouped by material, rounded coordinates), writes records in priority order and validates. Measured on 2026-12-03: `globe` 1.5 MB → about 420 KB, the Pomáz terrain 55 MB → about 24 MB (8.7 MB gzipped).
- **Phase 2:** `index.json` lists files that reference each other; large terrain is split into tile files under a parent of `ref` records, which also removes the need for Git LFS (Pages is not expected to serve LFS objects, to be verified).
- **Phase 3:** baked animation in stories (e.g. the 4.7 MB of matrices in `lark-4c-accident-story`) converted to curves.
