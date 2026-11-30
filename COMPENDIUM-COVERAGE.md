# Compendium coverage and differences

This independent browser project is based on the supplied text compendium and the reference pages below. Original official names are used as requested, but this implementation should not be mistaken for the commercial game or an exact recreation. Card figures and combat, level scaling, timing and synergistic details remain partly inferred and simplified.

## Custom Rainbow King and event presentation

The Rainbow King is an extra, unofficial playable ruler alongside the nine original-theme kings and the Joker. It starts with Rainbow cards, is guaranteed an opening troop, and receives only Rainbow cards through merchant, loot and card generation; Factory can create its Trash token. Its Prismatic Throne is a custom approximation. In a small scripted sample it won 3/3 King I games and 2/4 King III games, which is not enough to establish human-play balance.

Events and rewards overlay the live kingdom; the top-left inspection button hides the event without resolving the choice, then returns to it. The expansion tower has a rising pixel-art animation. Speed selection persists between battles and reloads. Events still occur before the numbered battle rather than at the official timing.

## Available pools

The nine king pools contain 73 entries in total; Rainbow has 17 selectable cards. Only these pool IDs are offered in starters, Joker, merchants and normal loot. Factory can additionally create the Piece of Trash discard token. Definitions from earlier prototypes remain in the code for save compatibility and internal regression checks, but their invented/substitute cards and Chaos preset are not offered in normal play. Old saved board/hand/deck/shop entries are mapped where possible; migration can change the function of an old card. A fresh game is recommended.

- **Nothing:** Soldier, Paladin, Archer, Tower, Farm, Blacksmith, Steel Coat, Wildcard.
- **Spells:** Wizard, Warlock, Shaman, Spire, Library, Static, Combustion, Offering.
- **Greed:** Mercenary, Thief, Dispenser, Vault, Beacon, Midas Touch, Mortgage, Over-invest.
- **Blood:** Imp, Bomber, Mangler, Cemetery, Demon Altar, Carnage, Vampirism, Sacrifice.
- **Nature:** Elf, Boar, Mycelium, Orchard, Forest, Poison Vial, Clone, Procreate.
- **Stone:** Ballista, Trapper, Trebuchet, Flamethrower, Cauldron, Quarry, Wallmaker, Earthworks.
- **Progress:** Defender, Executioner, Lab Rat, Converter, Concabulator, Recycler, Reinforce, Precision, Overhaul.
- **Nomads:** Mob, Raptor, Dragon's Den, Camp, Frost, Migration, Swords, Shields.
- **Time:** Orbiter, Warper, Hourglass, Portal, Amplifier, Adrenaline, Rewind, Regression.
- **Rainbow:** Unify, Temple, Shrine, Slime, Lonely, Haste, Echoform, Gigantify, Patronage, X-Ray, Broken Codex, Great Hall, Mantra, Reflector, Reactor, Factory and Leech. Names shown in-game are authoritative where the text source uses an alternate name.

Additional faction and universal decrees are included in council selection, subject to stacking limits. Most common hooks for gold, destruction, levels, permanent bonuses, summons, combat and yearly effects are implemented. Some effects are approximations, and every possible combination has not been tested.

## Key implementation choices and limits

- Forest affects surrounding troop health (+2% per level yearly), never walls. Only Stone Wallmaker creates the perimeter wall, which is destructible and strengthens yearly. Buildings/towers cannot be damaged or move; the Progress Mothership is a moving **base** while its marked ground plot remains the loss point.
- 120 fighters per troop plot is a deliberate engine safety cap; the exact count shown in the preview is spawned. Large swarms and mobile frame rates have not been comprehensively stress-tested. Some formations share graphics.
- The Rainbow encounter is fixed at year 18 rather than randomly timed. Defeating it gives Rainbow loot; rerolls retain that pool. Shrine, Temple, Slime, Lonely, Leech, Factory and the Rainbow tomes have functioning prototype effects. Broken Codex grants a random card instead of offering a choice. Reflector copies selected supported stat/enchantment tomes only; Reactor summons simplified Rainbow troops; Great Hall uses temporary summons. Several advanced interactions or numbers may differ from the source.
- Enemy waves use a prototype difficulty model and approximate stats. King III is substantially harder; bot results differ widely by faction. The heuristic bot won 25/27 King I and 12/27 King III seeded games, only three per king. This does not establish human-play balance or fidelity.
- Nine bases have distinct simplified attacks/passives; the Progress Mothership can be directed but does not reproduce its full commercial behavior. Some effects are omitted or approximated, including exact attacks, summon properties, visuals, faction synergies and progression. Not every feature or card combination is validated.
- Council, merchant, prophecy, diplomacy and expansion appear before the numbered battle instead of after battle and loot. Endless, Rival Challenge, shop rerolls, loot and diplomacy are simplified; Rival Challenge is offline only.
- New Rainbow Slime/Temple, Raptor, Boar, Elf and Lab Rat sprites supplement older generated and procedural art. Many cards still use shared compositions; art and animation are not commercial assets or exact visual matches.

## Tests

The source project ran 17 regression scripts including unit-like simulations and browser automation, plus two balance samples. Coverage includes normal and special card pools, targeted spells, Forest/Wallmaker, combat immunity, breach loss, annual and level hooks, Rainbow encounter and reward, Joker, old saves, desktop/mobile layout, the enemy preview and full immediate battle spawn. Tests cannot establish exact source parity and are not a substitute for manual play across devices.

## Reference sources

- User-supplied compendium: `9 kings_261130_153459.txt` (not redistributed).
- Official card reference: https://wiki.hoodedhorse.com/9_Kings/Cards
- Official kings, events, run and merchant references: https://wiki.hoodedhorse.com/9_Kings/Kings , https://wiki.hoodedhorse.com/9_Kings/Events , https://wiki.hoodedhorse.com/9_Kings/Run , https://wiki.hoodedhorse.com/9_Kings/Merchants
- Rainbow Army: https://9kings.wiki.gg/wiki/Rainbow_Army
- Wallmaker: https://9kings.wiki.gg/wiki/Wallmaker
- Farm: https://9kings.fandom.com/wiki/Farm
- Additional ability references: https://9kings.fandom.com/wiki/King_of_Spells and https://www.thegamer.com/9-kings-king-character-complete-list-deck-guide/
