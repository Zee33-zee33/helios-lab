# Physics and assumptions

## Units

| Quantity | Unit |
| --- | --- |
| Semimajor axis, orbital distance | AU |
| Orbital and storm velocity | km/s |
| Gravitational parameter | km³/s² |
| Solar angular movement | Degrees per modeled solar day |
| Temperature and air pressure | K and bar |
| Stellar mass, radius and luminosity | Solar units |

The implementation uses 149,597,870.7 km per AU, 86,400 s per day, and solar gravitational parameter 132,712,440,041.279 km³/s².

## Rotation

Ω(φ) = 14.4 − 4.4 sin²φ degrees/day. Period is 360/Ω. Lag relative to the equator is [Ω(0)−Ω(φ)] times elapsed solar days. The fit yields 25 days at the equator and 36 at the poles. At standard playback speed one second advances 0.15 modeled solar days. The shader and the plotted surface features use the same angular law. Flares, field loops, and eruptive morphologies are procedural. [NASA Sun facts](https://science.nasa.gov/sun/facts/)

## Two-body orbits

Given semimajor axis a and solar gravitational parameter μ, the period is P = 2π√(a³/μ). The solver normalizes mean anomaly M and uses Newton's method to solve E−e sin E = M. The focus-centered coordinates are a(cos E−e) and a√(1−e²)sin E. Thus r = a(1−e cos E) and v = √[μ(2/r−1/a)]. True anomaly is the polar angle from the focus.

The two highlighted wedges span equal time windows of 0.1 P. Each therefore has physical area 0.1πa²√(1−e²). The overview compresses orbit separations. The numerical model uses fixed coplanar two-body orbits and illustrative initial angles, with no perturbation or live ephemeris. [NASA Kepler’s laws](https://science.nasa.gov/solar-system/orbits-and-keplers-laws/)

## Storm propagation

The front speed relaxes towards w = 400 km/s with time constant τ = 1.25 days. Speed is w+(v₀−w)e^(−t/τ), and distance is r₀+wt+(v₀−w)τ[1−e^(−t/τ)] with r₀ set to the solar radius. Bisection solves for when the front distance equals the evolving Earth radius. The front is aimed at that predicted position in the display. The aurora visually decays after interception. There are no measured space-weather inputs or magnetic connectivity model. [NOAA coronal mass ejections](https://www.swpc.noaa.gov/phenomena/coronal-mass-ejections)

## Stellar evolution

The tracks start at 1, 15, and 35 solar masses. Main-sequence luminosity scales with M^3.5 through 10 solar masses and with M^2.5 above, matched continuously at the break. Radius scales with M^0.72. The Stefan–Boltzmann relation L/L☉ = (R/R☉)²(T/5772 K)⁴ computes effective temperature. Main-sequence lifetime is estimated as 10 Gyr × (M/M☉)/(L/L☉).

Other stages use representative radius and temperature waypoints. The model omits stages without a steady photosphere from the H–R diagram. Visual stage widths are adjusted for legibility. The compact remnant paths are examples, since composition, rotation, mass loss and binary evolution influence the outcome. [NASA star lifecycle](https://science.nasa.gov/mission/webb/star-lifecycle/) · [OpenStax stellar radii](https://openstax.org/books/astronomy-2e/pages/18-3-diameters-of-stars)

## Planet climate

Flux relative to Earth is (L/L☉)/(a/AU)². The global equilibrium temperature is [F(1−A)/(4σ)]^¼, where A is Bond albedo and the factor of four assumes uniform redistribution across the sphere. The surface estimate adds a user-selected greenhouse temperature offset. The water check compares with the triple-point pressure, freezing point, and a pressure-dependent boiling estimate. An orbit inside any current or earlier modeled photospheric radius is flagged as engulfed.

The UV proxy integrates a blackbody spectrum below 400 nm at the top of the atmosphere. It is scaled relative to the solar baseline. The model leaves out surface UV shielding, weather, climate feedback, and long-term atmosphere loss. It screens idealized conditions for water and leaves biological viability undetermined. [NASA habitable zone](https://science.nasa.gov/resource/what-is-the-habitable-zone/) · [Caltech planetary thermal balance](https://sites.astro.caltech.edu/ay1/Ay1_Lecture6.pdf)
