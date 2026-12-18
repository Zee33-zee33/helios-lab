# Contributing

Use Node.js 22 or newer. Work in `src/` rather than editing the generated offline HTML. Keep each change within its observing mode or put reusable behavior in `src/shared/`. When adding a source file, put it in `scripts/source-order.json` after its dependencies.

1. Describe the expected observation or model behavior.
2. Update the feature and its documented assumptions. Keep units explicit at model boundaries.
3. Add or update a numerical regression for changes to equations, constants or reference behavior.
4. Run `npm run release:html` and `npm run check`.
5. Follow the relevant parts of the [browser checklist](docs/VALIDATION.md).

For a bug report, include the mode, the relevant slider values, steps to reproduce, browser and OS, and the actual result. For science feedback, include the model being questioned and a reference or reproducible calculation.
