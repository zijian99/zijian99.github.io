# ZJ's HD-2D Three.js Portfolio

Live site: **https://zijian99.github.io/**

An interactive **HD-2D (2.5D sprites in lit 3D)** playable portfolio built with **Vite + TypeScript + Three.js**, featuring three explorable realms:

- **Grand Palace of Resonance** — Gothic cathedral showcasing ZJ's 6 featured GitHub projects, Arcane Library (skills & extra repos), Royal Dais (profile & timeline), and Crystal Waystone (LinkedIn / GitHub / NTU FYP).
- **Sector 5 Slums Church** — *Final Fantasy VII Remake*-inspired wooden sanctuary with the sunlit yellow lily patch and Aerith, Cloud, Tifa, and Zack.
- **Sakura Campus Walkway** — *Bokutachi no Remake*-inspired ascending cherry blossom hill leading to Oonaka University of Arts.

## Controls

- `WASD` / Arrow keys / Click floor: Move (`Shift` to dash)
- `E` / Click: Inspect shrine or talk to characters
- `C` / Click portrait: Switch character (`Azure Swordsman` / `SOLDIER 1st`)
- `M`: World Map (switch realms or warp to any marker)
- `P`: Quick Project List drawer
- `♪ BGM`: Load local `.mp3`/`.ogg`/`.wav` per map (or place `palace.mp3`, `church.mp3`, `sakura.mp3` in `public/audio/`)

## Development & Deployment

```bash
npm install
npm run dev      # Local dev server
npm test         # Run layout unit tests
npm run build    # Type-check & production build
npm run deploy   # Build & publish to GitHub Pages (gh-pages branch)
```
