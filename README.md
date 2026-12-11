<div align="center">

# 🧪 Potion Pour

### *One drop of potion. Fifty bolts of lightning.*

**Time your pour through runic gates to multiply and colour your magic, and match the right element before the horde reaches your cauldron.**

## ▶ [**PLAY NOW in your browser**](https://abaudat.github.io/potion-pour/)

*Mobile & desktop · No install · English, Español, Français, 日本語, 简体中文, 繁體中文*

<img src="docs/screenshot_boss.png" width="300" alt="Boss fight against a giant Magma Brute"> &nbsp; <img src="docs/screenshot_dig.png" width="300" alt="Dig level: drops erode the crumbling crypt stone">

</div>

---

## 🔥❄️⚡ How it plays

A flask swings across the top of a magical board. **Tap to pour one drop.**

- Every **runic gate** a drop falls through **multiplies** it (×2 … ×10) and **dyes it** with the gate's element.
- Every drop that reaches the **cauldron** is fired as a bolt at the closest monster.
- Monsters march towards your cauldron. **Match their weakness** for double damage:

> **Fire** ›  **Frost** ›  **Storm** ›  **Fire**  — each element deals ×2 to the next one, ×0.5 to the one before.

Your flask holds a limited number of drops: win with drops to spare to earn ⭐⭐⭐.

## 🗺️ 15 levels, 3 acts, 3 bosses

| Act | Foes |
|---|---|
| **I — The Ember Road** | Hordes of Ember Imps, Frost Golems, Spark Wisps · **Boss: Giant Frost Golem** |
| **II — The Crumbling Crypt** | + Magma Brutes, shielded Ice Wraiths, element-shifting Prism Knights · **Boss: Giant Magma Brute** |
| **III — The Storm Peak** | Everything, with ×10 gates · **Final boss: Thunder Ogre** |

Every board is packed: full rows of runic gates, moving gates, crumbling stone to dig through, spinners, pegs, bounce pads, and **locked jackpot gates** (×10, ×15, ×20) that you smash open with your drops.

<div align="center"><img src="docs/cast.png" width="640" alt="The cast"></div>

## 🛠️ Under the hood

- Vanilla JavaScript + Canvas 2D, no build step, no dependencies.
- Custom drop physics (colliding drops, walls, pegs, bounce pads, spinners, erodable dig cells) with weight-merging to keep thousands of drops smooth.
- Procedural Web Audio sound effects and music.
- Sprites rendered in **Blender** from CC0 / CC-BY base models, restyled with a toon ramp + ink outline pipeline (`art/`). See [`art/source/CREDITS.md`](art/source/CREDITS.md).
- Headless balance tools: `node tools/sim.mjs` (bot playthroughs) and `node tools/tune.mjs` (auto-tunes enemy HP per level).
- Design docs: [`spec/spec.md`](spec/spec.md) · brainstorm log: [`spec/brainstorm.md`](spec/brainstorm.md).

Run locally: `python -m http.server` in the repo root, then open http://localhost:8000.

## Credits

3D base models by **Quaternius** (CC0), and others listed in [`art/source/CREDITS.md`](art/source/CREDITS.md). Fonts: Lilita One & Nunito (Google Fonts, OFL).
