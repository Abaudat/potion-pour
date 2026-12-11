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
