# itzzzme

My portfolio: a small city where every building is a system I built, running.

- **Telephone exchange**: the bank call I built at Sprinklr. Answer 1, 2, or don't.
- **Railway junction**: [PrefixGate](https://github.com/Tathya1/PrefixGate). Switch the routing rule and watch the cache hits change.
- **Three terraces**: [vecdex](https://github.com/Tathya1/vecdex). A real layered graph search over 70 posts.
- **Harbour**: [orderflow](https://github.com/Tathya1/orderflow). Guess the next price move, using odds measured on real data.
- **Library**: [nyaya](https://github.com/Tathya1/nyaya). 582 books, one per passage it can search.
- **32-storey tower**: [activation steering](https://github.com/Tathya1/Dynamic-Activation-Steering), a team project of five. One floor per model layer.
- **Warehouses**: my [network file system](https://github.com/Tathya1/Network-File-System). Take a server down.

## Run it

```
npm install
npm run dev
```

`npm run build` type-checks and writes `dist/`. Pushing to `main` deploys to GitHub Pages once Pages is set to "GitHub Actions" in the repo settings.

## How it is made

- three.js, TypeScript and Vite. No models, textures or video: every shape is made in code (`src/city/kit.ts`) and merged, so a building is a handful of draw calls.
- All words and numbers are in `src/content.ts`. `src/render.ts` turns them into HTML at build time, so the page reads fully with no JavaScript or WebGL.
- Scrolling sets one weight per section. The camera, the city coming apart and the time of day all come from those weights (`src/city/stage.ts`).
- Slow machines get fewer pixels instead of fewer frames. Drawing stops when the city is off screen. Reduced motion is respected.
- Type is [Anek](https://github.com/EkType/Anek) by Ek Type (SIL Open Font License). Licences are in [public/licenses.txt](public/licenses.txt).

Why it looks like this, and what I left out, is in [PLAN.md](PLAN.md).

## Where the numbers come from

Each figure is from that project's README or results files. The harbour's odds are the measured up-move rates by order-book imbalance in orderflow's hold-out results for BTCUSDT. The junction, terraces and warehouses are small simulations; the figures quoted beside them are from the real systems.
