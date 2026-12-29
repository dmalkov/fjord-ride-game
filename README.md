# Fjord Ride

A calm bike ride along a Norwegian fjord, painted like an anime film. It runs
in your browser, with nothing to install.

[![A cyclist rides beside a fjord while summer turns to autumn, winter and spring](docs/ride.gif)](https://claude.ai/artifact/BPHWwTbssKs3bkpjrVJE7G)

**[Play Fjord Ride](https://claude.ai/artifact/BPHWwTbssKs3bkpjrVJE7G)**

There are no points, timers or goals. Tap to pedal, coast down the hills and
look around.

- **Change the season.** Slide through the whole year: blossom, high summer,
  golden autumn and deep snow. When the snow comes, the rider pulls on a
  sweater and the bike gets fat tires.
- **Change the time of day.** Go from sunrise to a night ride with the lamps
  on, under the northern lights.
- **Listen.** Real recordings of Nordic birds, sheep bells and lake water,
  with a quiet piano behind them.

## Controls

| | Keyboard | Touch |
|---|---|---|
| Pedal | Tap Space | Tap |
| Steer | Left and right arrows | Slide a thumb |
| Brake | Down arrow | Slide a thumb down |
| Ring the bell | B | Bell button |

## Work on the code

You only need this to change the game. It is plain JavaScript with
[three.js](https://threejs.org), and there is no build step.

Browsers won't load the game straight from a file on disk, so open this folder
with any local web server. If you have Node.js, this one works:

```sh
npx serve
```

Then open the address it prints.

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
