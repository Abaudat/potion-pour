# Potion Pour — Specification

## Elevator pitch
"One drop of potion. Fifty bolts of lightning. Time your pour through runic gates to multiply and colour your magic, and match the right element before the horde reaches your tower."

## Hook
Cup Heroes-style gate multiplication with an elemental twist: gates are coloured by element and every enemy is weak to one element and resists another, so the player aims for the right colour, not just the biggest multiplier. Wrapped in a bright arcade alchemist theme.

## References
- **Gameplay:** Cup Heroes (gate multiplication with a pourer above a battle lane); Dig This!, Sand Ball – Dig Game, Gravity Sand Balls (dig mechanics).
- **Visual / quality bar:** Cup Heroes ads, Zombie Miner ads, Clash Royale. Palette harmony and art quality must match these references.

## Platform
- Web, hosted on GitHub Pages. Desktop and mobile browsers, portrait orientation.
- Languages: English, Spanish, French, Japanese, Simplified Chinese, Traditional Chinese.

## Screen layout (portrait)
- **Top ~35%: battle lane**, side view. The cauldron stands on the left; enemies walk in from the right. There is no player character: the cauldron fires the bolts and is what the enemies attack.
- **Bottom ~65%: board.** The flask swings along the top edge; the cauldron mouth spans the bottom edge.

## Core loop
- The flask oscillates left and right automatically. **One tap/click pours one drop.**
- The flask holds a limited number of drops per level, shown as a counter on the flask.
- A drop falls through the board under gravity. Passing through a **gate** (element colour + multiplier xN) turns it into N drops of that gate's colour. Gates have no other effect.
- A freshly poured drop is neutral. A drop's colour is the colour of the **last gate** it passed.
- Each drop that reaches the cauldron is fired as a **bolt** of its colour at the **closest enemy**.
- **Damage:** 1 per bolt. Weakness ×2, resistance ×0.5, neutral ×1.
- **Element triangle:** Fire beats Frost, Frost beats Storm, Storm beats Fire.
- Enemies walk towards the cauldron at a constant speed that depends on their type.
- **Win:** all enemies of the wave are defeated.
- **Lose:** an enemy reaches the cauldron, or the flask is empty, no drops remain on the board and enemies remain.
- **Stars:** 1 for a win; 2 with ≥25% of the drops left in the flask; 3 with ≥50% left.

## Controls
- Tap (mobile) or click / Space (desktop): pour one drop. There are no other inputs during play.

## Board elements
| Element | Behaviour |
|---|---|
| Gate | Element colour + multiplier. Can be static or moving. |
| Wall / ramp | Static solid geometry that deflects drops. |
| Moving gate | Slides back and forth or orbits along a fixed path. |
| Dig stone | Crumbling stone cells. Each drop hitting a cell chips it; cells break after a set number of hits. |
| Spinner | Rotating paddle/wheel that bats drops. |
| Bounce pad / peg | Bouncy surfaces and Plinko pegs that scatter drops. |
| Locked gate | Closed (solid) until its crystal switch receives X hits, then opens permanently. |
| Conveyor | Belt that carries drops sideways. |

## Enemies
Each enemy has one fixed element, except the Prism Knight.

| Enemy | Element | Speed | HP | Role |
|---|---|---|---|---|
| Ember Imp | Fire | Fast | Low | Comes in swarms |
| Frost Golem | Frost | Slow | Very high | Tank |
| Spark Wisp | Storm | Very fast | Very low | Rusher |
| Magma Brute | Fire | Medium | High | Bruiser |
| Ice Wraith | Frost | Medium | Medium | A shield absorbs the first N damage |
| Thunder Ogre | Storm | Slow | Very high | Final boss |
| Prism Knight | Cycles Fire → Frost → Storm every 4 s | Medium | High | Late game |

## Progression
15 levels in 3 acts of 5. Levels unlock sequentially; each act ends with a boss level.

| Act | Levels | Board elements | Enemies | Multipliers | Boss |
|---|---|---|---|---|---|
| 1 | 1–5 | Classic, then moving gates | Imps, Golems, Wisps | x2–x3 | Level 5: giant Frost Golem |
| 2 | 6–10 | Dig, spinners, locked gates | + Brutes, Wraiths | x3–x5 | Level 10: giant Magma Brute |
| 3 | 11–15 | Conveyors, pegs, mixed boards | + Prism Knight | x5–x10 | Level 15: Thunder Ogre |

- Stars and unlocked levels are saved in localStorage.
- No shop, currency, upgrades or meta-progression.

## Ambience
Bright arcade spectacle: saturated colours, big damage numbers, screen shake, combo counters, glowing drops. Playful and high-energy.

## Art style
- Chunky, toy-like 3D models rendered to 2D sprites, with soft shading and thick outlines.
- Saturated but harmonised palette. Each element has an instantly readable hue: Fire orange-red, Frost cyan, Storm violet-yellow.
- Quality bar: Cup Heroes ads, Zombie Miner ads, Clash Royale.

## Sound
- SFX: glassy plink per drop with pitch rising as a stream multiplies; chunky gate whoosh; per-element hit sounds (fire sizzle, frost crackle, storm zap); heavier crunch + screen shake on weakness hits; star tally.
- Music: one upbeat, playful looping track (pizzicato, marimba, light drums) and a more intense boss variant.
- All audio is generated with Web Audio. A mute button is always available.

## User flow
Title screen → level map (15 nodes with stars) → level → result screen (stars, retry, next level).
