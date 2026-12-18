# Helios Lab

**Explore the Sun, design an orbit, evolve a star, and see what happens to its planets.** Helios Lab is an offline astronomy simulator by **Z. Inshan**. The physics models, graphics, and playback controls run entirely in your browser.

## A note from Z. Inshan

> I wanted a simulator where I could change something and see what happens. I started with solar flares, then added the questions I wanted to play with. How fast does a planet move when it gets close to its star? What happens to a world when that star changes? My favorite part is being able to pause everything, change one number, and watch the math show up on screen.
>
> — **Z. Inshan**

## Run it

Download [Helios-Lab.html](https://raw.githubusercontent.com/Zee33-zee33/helios-lab/main/app/Helios-Lab.html) and open it in a desktop browser. On GitHub, you can also go to [the offline build](app/Helios-Lab.html) and use **Download raw file**. The file works offline and includes its own graphics.

To build from source, use Node.js 22 or later. There are zero npm dependencies.

```sh
git clone https://github.com/Zee33-zee33/helios-lab.git
cd helios-lab
npm run build
```

Open `dist/index.html`. Run `npm run check` to regenerate and verify the release build and run the tests.

## Explore the simulator

| Mode | What you can change | What drives it |
| --- | --- | --- |
| Solar Activity | Seven scenes, camera, views, latitude, time | Differential rotation, camera projection, procedural event animation |
| Planet System | Four planets, a custom ellipse, equal-time wedges | Kepler's equation and vis-viva |
| Space Weather | Launch speed and simulated mission time | Analytic front propagation and an Earth intercept solver |
| Star Life Cycle | Three starting masses and six stages per track | Main-sequence scaling, illustrative waypoints, and an H–R diagram |
| Planet Climate | Orbit, albedo, pressure, greenhouse warming | Inverse-square flux, radiative equilibrium, and a water phase check |

### Try these first

1. **Solar Activity → Surface rotation.** Set the tracked latitude to 70° and play at 4×. Watch it lag behind the equatorial marker.
2. **Planet System → Test orbit.** Set eccentricity near 0.7 and enable **Equal-time wedges**. Compare the two wedges around the ellipse.
3. **Star Life Cycle → Load Earth-like baseline.** Move the planet from 1 AU to 2 AU. Compare the light and temperature, then jump to **Red giant** with the same orbit.

## Documentation

| Guide | What it covers |
| --- | --- |
| [User guide](docs/USER-GUIDE.md) | Controls, replay, and experiments |
| [Physics](docs/PHYSICS.md) | Equations, constants, scientific assumptions, and sources |
| [Architecture](docs/ARCHITECTURE.md) | Rendering, clocks, source organization, and offline packaging |
| [Validation](docs/VALIDATION.md) | Automated checks, numerical reference points, and a GPU checklist |
| [Contributing](CONTRIBUTING.md) | How to change a model, presentation, or test |
| [Changelog](CHANGELOG.md) | Initial public release scope |

The simulator uses accelerated playback, representative stellar tracks, and fictional planet alignments. The model panels in the interface explain the assumptions behind each readout.
