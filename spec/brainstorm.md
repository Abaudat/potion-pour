# Potion Pour — Brainstorm log

Append-only log of brainstorming sessions.

## 2026-12-11

### Gameplay reference: Cup Heroes (Voodoo / Studio 501)
- Split-screen hybrid-casual game: top half, a hero auto-fights a horde in a side-view lane; bottom half, a hand pours ping-pong balls from a cup through a vertical board of multiplier gates (x2, x3, x4, x5; green = higher, olive = lower), with walls/ramps and blue bounce pads. Balls reaching the bottom are collected.
- In Cup Heroes, balls are currency for a 3-card skill shop between waves (roguelite, ~15 waves per run), plus heavy meta progression and ads.
- Strengths: the satisfying "1 ball becomes 4000" moment you steer by moving the cup; a clear link from pour to power.
- Weaknesses reviewers cite: the two halves feel "taped together" (the pour has nothing to do with combat apart from currency), repetitive boards and enemies, grind spike, heavy ads.
- Sources: https://apps.apple.com/us/app/cup-heroes/id6469621221 , https://www.thexboxhub.com/cup-heroes-review/

### Gameplay reference: dig games (for dig levels)
- Dig This! / Dig This 2 (Voodoo): carve a path in sand with your finger to guide balls into a cup.
- Sand Ball – Dig Game: dig sand to release balls that multiply as they fall.
- Gravity Sand Balls: clear blockages by digging so balls fall into a container.

### User decisions
- Original game, own theme/name/art. NOT a recreation of Cup Heroes.
- NO special effects on gates. NO shop / roguelite / skill cards.
- Structure: a series of levels with increasingly strong enemies and increasingly high multipliers.
- Graphics: crisp, good-looking 2D; may be generated from 3D models and then rendered to sprites.
- Levels must be varied, not just empty boards with gates. Explicitly requested:
  - dig levels where the drops erode sand/dirt to open a path (inspired by the dig ads above);
  - moving gates the player must aim at by moving the pourer;
  - other varied obstacles.
- Theme: **Alchemist's flask**. A wizard tips a flask; glowing potion drops fall through runic multiplier gates; collected drops fill a cauldron that powers the wizard's spells against the enemy wave. Dig levels can be crumbling dungeon stone. (Rejected alternatives: miner's cart/gold, seed sack/sprout soldiers, honey pot/bees, hourglass/sand.)
- Name: **Potion Pour** (repo: potion-pour).

### Still open
Elevator pitch, hook vs. references, the concrete loop (how exactly drops turn into damage, win/lose condition per level, whether the pour and battle run at the same time), ambience, exact art style/camera, level types list, enemy roster, progression curve, controls (drag to move flask? tap to pour?).

## 2026-12-11 (continued)

### Pour ↔ fight link (answer to the "taped together" weakness)
- Options proposed: (1) drops are the spells via element-coloured gates; (2) board is the battlefield; (3) live pour/fight pressure. User chose **1 only**.
- Gates are **colour-coded** (element) + multiplier. Drops reaching the cauldron are cast as spells; every enemy has element strengths/weaknesses.
- **3 elements** in a triangle: Fire > Frost > Storm > Fire. Weakness x2, resistance x0.5 (proposed).
- Rule: a drop takes the colour of the **last gate** it passed (proposed, not objected to).

### Concrete loop (user's design)
- The flask has a **limited number of drops**. Each pour releases **one drop** (which multiplies through gates).
- Enemies walk towards the wizard in **real time at a constant speed, different per enemy type**.
- Each drop reaching the cauldron is **shot as a bolt and hits the closest enemy**.
- Lose: an enemy reaches the wizard, or the flask is empty and no drops remain while enemies are alive. Win: wave cleared.

### Controls
- Options: drag & release vs auto-sweep & tap. User chose: **flask oscillates left↔right automatically; one tap/click = one pour**.

### Ambience
- Options: cosy whimsical workshop / gothic dungeon / bright arcade. User chose **bright arcade spectacle**: saturated colours, big numbers, screen shake, combo counters.

### Art style
- **Chunky pre-rendered 3D → sprites** (toy-like, soft shading, thick outlines).
- Named visual references, used as the quality bar: **Cup Heroes ads, Zombie Miner ads, Clash Royale**. User insists on matching their quality, especially **colour palette harmony and art quality**.
- Layout: portrait, battle lane on top, board below.

### Level types (accepted 1–7, rejected 8)
1. Classic: static gates, walls, ramps.
2. Moving gates: slide/orbit; time the tap against the flask swing.
3. Dig: crumbling dungeon stone eroded by drops.
4. Spinners: rotating paddles/wheels.
5. Bounce pads / pegs (Plinko).
6. Locked gates: open after X drops hit a crystal switch.
7. Conveyors: belts move drops sideways.
- Rejected: explosive barrels.

### Enemy roster (accepted; single fixed element per enemy)
| Enemy | Element | Speed | HP | Role |
|---|---|---|---|---|
| Ember Imp | Fire | Fast | Low | Swarms in groups |
| Frost Golem | Frost | Slow | Very high | Tank |
| Spark Wisp | Storm | Very fast | Very low | Rusher |
| Magma Brute | Fire | Medium | High | Mid-game bruiser |
| Ice Wraith | Frost | Medium | Medium | Shield must break first |
| Thunder Ogre | Storm | Slow | Very high | Boss |
| Prism Knight | Shifts element every few seconds | Medium | High | Late game (only exception to single element) |

### Progression (accepted)
- 15 levels, 3 acts of 5, each act ends with a boss level.
  - Act 1 (1–5): classic → moving gates; Imps, Golems, Wisps; multipliers x2–x3.
  - Act 2 (6–10): dig, spinners, locked gates; + Brutes, Wraiths; x3–x5.
  - Act 3 (11–15): conveyors, bounce pegs, mixed boards; Prism Knight; Thunder Ogre final boss; x5–x10.
- 1–3 stars based on drops left in the flask at victory.
- No meta-progression, upgrades or currency.

### Still open
Elevator pitch, hook statement, sound, level-by-level detail, tuning numbers.

### Elevator pitch (chosen: option 1)
"One drop of potion. Fifty bolts of lightning. Time your pour through runic gates to multiply and colour your magic, and match the right element before the horde reaches your tower."
- Rejected drafts: "Your flask is your spellbook…", "Pour, multiply, obliterate…".

### Hook
- First draft ("the pour IS the fight", aiming = target selection, no grind) rejected by the user as overstated: our only specificities are **the theme and the weakness cycle**.
- Accepted: Cup Heroes-style gate multiplication with an elemental twist: gates are element-coloured and every enemy is weak to one element and resists another, so you aim for the right colour, not just the biggest multiplier. Wrapped in a bright arcade alchemist theme.

### Sound (accepted)
- SFX: glassy plink per drop (pitch rises as a stream multiplies), chunky gate whoosh-bonk, per-element sizzle/crackle/zap on hit, heavier crunch + shake on weakness hit, tally sound for stars.
- Music: one looping upbeat playful track (pizzicato/marimba/light drums) + an intense boss variant.
- Procedural / Web Audio to start; mute button.

## 2026-12-11 (art pass)
- First Ember Imp built from Blender primitives was rejected by the user as "way too simple and round". Direction given: find references / existing models and start from them instead of from scratch.
- Approach adopted: CC0 (and a few CC-BY) base models from Poly Pizza (mostly Quaternius), restyled in Blender with our palette, a 3-step toon ramp, rim light and ink outline, rendered to sprites. User: "much better".
- Wizard: several bases tried (Quaternius Wizard, Animated Wizard, Wizard Gnome, Grey Wizard). User picked Grey Wizard, then decided to **remove the wizard from the game entirely**: the cauldron is the defended object and fires the bolts; enemies walk to the cauldron.

## 2026-12-11 (prototype feedback #1)
User feedback on the first prototype:
- Levels way too empty: in the ads there is basically no free space. → Boards are now dense; gates are full-width rows split by posts (as in the ads), plus ramps, dividers, pegs.
- Gates too plain → richer gates: glossy energy bands, moving shimmer, element rune + big ×N label, stone posts with gold caps.
- Don't spread mechanisms over three acts; introduce them ASAP → L1 rows, L2 moving gates, L3 dig, L4 spinners, L5 locked gate; then mixed.
- Remove conveyors.
- Locked gates must be a big payoff (they could be ignored) and the gate itself is the lock (no crystal) → locked gates are high multipliers (×6–×20), solid until hit N times, placed where drops land.
- All enemies spawn at the start but move slower, so a big jackpot kills a crowd (dopamine) → packed formation of 18–40 enemies, slow march; bolts spread over the crowd (closest enemy not already doomed).
- Also added drop-drop collisions so streams pile up like the ads.

## 2026-12-11 (prototype feedback #2)
- Gate placement didn't make sense: e.g. level 4 only allowed frost bolts because a bottom funnel hid the other gates. → Rule: where you pour must decide the final colour; the last shelf always has exits of different elements. A route-checker tool (tools/routes.mjs, tools/search.mjs) drops a test bead from every flask position and verifies the colour mix.
- Ads have earth and background, not a huge empty space with gates. → Boards are now earth cross-sections (textured soil, pebbles, crystals) carved into tunnels/chambers; gates sit in openings of earth shelves.
- Gate placement must be much less even, more heterogeneous. → Shelves have random tilts, piece heights, opening widths; boards are generated from seeds and the best seeds are chosen by the route checker.

## 2026-12-11: prototype feedback #3
- User: gates were slightly narrower than their earth opening in places, so balls got stuck; make gates extend into the ground.
- Decision: shelf gates now span the full opening plus 10 px into the earth on each side, at a height where both sides are solid; the stone posts are gone. Seeds re-picked and HP re-tuned for the new boards.

## 2026-12-11: prototype feedback #4
- User: knockback pushed enemies off screen; some balls got stuck in the walls (make the whole wall solid, not just its edge); after big jackpots the cauldron sometimes stopped firing (enemy off screen?).
- Decisions: knockback can never push an enemy past the right edge of the lane. Earth is solid: a drop found inside a rock is pushed out through the nearest edge, and a drop making no progress for 0.8 s (crevice narrower than a drop) hops to the nearest free spot below. Pegs are kept a drop-width clear of earth and gates. Bolts can target any living enemy, including ones not yet on screen, so a jackpot never stalls. HP re-tuned.
