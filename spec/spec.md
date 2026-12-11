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
- The whole wave is present from the start: enemies stand in a packed formation (front at mid-lane, three ranks deep) and march slowly towards the cauldron at a constant speed that depends on their type. Large crowds make big multiplier streams pay off visibly.
- Each bolt targets the closest enemy that is not already doomed by bolts in flight, so a big stream spreads across the crowd instead of overkilling one target. Enemies not yet on screen can be targeted too, so the cauldron never stops firing while drops are queued. Hits knock enemies back slightly, but never past the right edge of the lane.
- Drops collide with each other, so big streams pile up and flood the board.
- **Win:** all enemies of the wave are defeated.
- **Lose:** an enemy reaches the cauldron, or the flask is empty, no drops remain on the board and enemies remain.
- **Stars:** 1 for a win; 2 with ≥25% of the drops left in the flask; 3 with ≥50% left.

## Controls
- Tap (mobile) or click / Space (desktop): pour one drop. There are no other inputs during play.

## Board elements
Boards are dense and earthy: the board is a cross-section of earth carved into tunnels and chambers, with textured soil, pebbles and embedded glowing crystals. Drops only travel through the carved space; there is no large empty area.

- Earth shelves cross the board at uneven heights and angles. Their tops slope into openings, and each opening is spanned by a gate whose ends sink into the earth on both sides (no gap for drops to catch on), so gates have varied widths, heights and offsets rather than a regular grid.
- Routing is a real choice: the colour a drop ends with depends on where it is poured. Every level's last shelf has exits with different elements, and no funnel forces a single colour.
- Drops never rest: a drop that stops moving is nudged loose.

| Element | Behaviour |
|---|---|
| Gate | Spans an opening in an earth shelf, its ends embedded in the earth on both sides. Has an element colour and a multiplier. |
| Moving gate | A gate sliding back and forth on a rail across a chamber. |
| Locked gate | A high-multiplier gate (×6 to ×20) that is solid while locked. Each drop that hits it counts down its lock; at zero it opens permanently. Locked gates sit where drops naturally land, so they are the big payoff of the level. |
| Earth | Fully solid shelves, walls and islands that channel drops; drops can never lodge inside or get wedged in a crevice. |
| Dig stone | Crumbling stone cells. Each drop touching a cell chips it; cells break after a set number of hits. |
| Spinner | Rotating paddle that bats drops. |
| Peg / bounce pad | Plinko pegs scatter drops; bounce pads fling them back up. |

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
15 levels in 3 acts of 5. Levels unlock sequentially; each act ends with a boss level. Every mechanism is introduced in the first five levels, then levels mix them freely with growing multipliers and crowds.

| Level | Introduces |
|---|---|
| 1 | Gates, earth shelves |
| 2 | Moving gates |
| 3 | Dig stone |
| 4 | Spinners |
| 5 | Locked gate (boss: Giant Frost Golem) |

| Act | Levels | Enemies | Multipliers | Boss |
|---|---|---|---|---|
| 1 | 1–5 | Imps, Golems, Wisps | x2–x3, locked x10 | Level 5: Giant Frost Golem |
| 2 | 6–10 | + Brutes, Wraiths, Prism Knights | x2–x5, locked x6–x15 | Level 10: Giant Magma Brute |
| 3 | 11–15 | All | x3–x10, locked x10–x20 | Level 15: Thunder Ogre |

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
