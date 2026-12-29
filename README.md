# Fjord Ride

An anime-style bike ride along a Norwegian fjord, built with three.js. It is a
static site with no build step.

Live version: https://claude.ai/code/artifact/5417ed91-975a-4f00-9f40-ee2fd1cf4547

## Run it

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk won't
work, because browsers block JavaScript modules on `file://` pages.

## Layout

- `index.html`: page, title screen and controls
- `src/`: game code (`main.js` is the entry point, `game.js` the riding, `rider.js` the rider and bike, `audio.js` the sound)
- `src/season.js`: the year behind the season slider. One value from 0 to 1 (both ends are midwinter) sets the snow line, snow depth, leaf colour, bare branches, blossom, flowers and light
- `src/weather.js`: snowflakes, falling leaves and petals, chimney smoke and tire tracks in the snow
- `assets/`: textures, terrain height maps, fonts and the rider (`rider.json`, `rider.webp`, `rider_n.webp`)
- `assets/sounds/`: recordings of birds, sheep, insects and water, with their licences in `CREDITS.md`
- `tools/sounds/`: script that cuts those sounds from the original recordings
- `tools/seasons/trees.py`: draws the leafless winter trees (`assets/winter.webp`)
- `tools/rider/`: scripts that build the rider from MakeHuman's CC0 body and clothes
- `lib/`: bundled three.js

## What can be rebuilt

The rider can be rebuilt with `tools/rider/`. The scripts that originally
generated the terrain and textures are lost; only their output in `assets/`
remains.

## License

The code is under the [MIT license](LICENSE). The font, sounds, rider model,
bundled libraries and artwork have their own terms: see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
