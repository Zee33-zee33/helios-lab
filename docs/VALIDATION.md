# Validation

Run `npm run check` from the repository root. It builds the HTML, checks that the checked-in offline build matches, and runs the Node test runner. Use `npm run release:html` to refresh the checked-in HTML after editing source.

## Numerical reference points

| Case | Expected value or property |
| --- | --- |
| Solar equator and pole | 25 and 36 modeled days per rotation |
| Circular Earth-radius orbit | Approximately 365.257 days and 29.78 km/s |
| Test orbit a = 1 AU and e = 0.8 | 0.2 AU at perihelion, 1.8 AU at aphelion |
| Earth-directed storm | Faster launch reaches Earth sooner with the same launch day |
| Stellar calibration | 1 solar mass has 1 solar luminosity and 10 Gyr of modeled main-sequence lifetime |
| Earth-like planet at 1 and 2 AU | The second receives 0.25× the light at the first |
| Earth-like equilibrium | Approximately 255 K before +33 K illustrative greenhouse warming |
| Sub-triple-point pressure | Marked unsuited for stable surface liquid water |

## Browser checklist

- Open the offline HTML with networking disabled and check all three modes.
- Start a solar event, scrub and replay, rotate the camera, and switch layers.
- Confirm the shader renders on WebGL and the Canvas fallback remains readable when WebGL is unavailable.
- Resize to a narrow phone viewport and check keyboard focus, clipping, transport controls, and scroll behavior.
- Compare the custom orbit wedges, launch two storms with different speeds, and scrub past arrival.
- Switch all stellar tracks, inspect the H–R point, and test the climate baseline, a frozen case, and an engulfed orbit.

Numerical tests exercise production equations. A real browser is required to validate GPU output and performance.
