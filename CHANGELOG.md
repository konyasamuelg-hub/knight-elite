# Changelog — Knight's Path

## v0.4.0 — The Skill Tree & Build Overhaul
### New Features
- **Classless 4-Column Branching Skill Tree (`5 → 3 → 1`)**:
  - Four main branches: **Combat**, **Agility**, **Magic**, and **Build**.
  - **Exclusive Phase 2 Specializations**: Choose between two distinct paths per branch (*Fencer / Crusher*, *Acrobat / Marksman*, *Archmage / Runesmith*, *Architect / Shieldwall*).
  - **3 Cross-Branch Hybrid Bridges**: Unlock **Power Dash**, **Nature's Bond (Druid Wolves)**, and **Runic Fortification**.
  - **Phase 3 Capstone Perks**: *Battle Frenzy*, *Shadow Hunter*, *Cataclysm*, and *Royal Citadel*.
  - **Dynamic Hero Title & Respec**: Hero title updates automatically in the HUD based on your invested branches, and skill points can be reset for gold.
- **Loadout System & Secondary `[RMB]` Abilities**:
  - Melee weapons categorized as `[1H]`, `[2H]`, or `[Daggers]` alongside a backup ranged weapon (`1H + Shield`, `2H`, or `Daggers`).
  - Added **Mana** and **Stamina** bars to the HUD with `[RMB]` abilities (**Shield Block / Shield Bash**, **Arcane Blast**, or **Heavy Cleave**).
- **Fortress Progression Gating**:
  - Investing into **Build** and **Runic Fortification** progressively unlocks advanced gates, traps (*Runic Mines*), and units (*Shieldbearer*).
- **Monster & Boss Audio + Godot 4 Prep**:
  - Added custom monster/boss SFX clips for waves, boss spawns, shield slams, and boss deaths.
  - Exported `data/game_balance.json` and `data/skill_tree.json` for future Godot 4 porting.

### Balance & Fixes
- **Independent Weapon Cooldowns**: Separated `meleeCd` and `rangedCd` so crossbow reload no longer blocks melee swings on weapon swap.
- **Crossbow & Stamina Tuning**: Set *Light Crossbow* cooldown to `1.82s` and reduced stamina regeneration (`7/s`).
- **Daggers Buff**: Increased dagger reach, added `15%` critical chance (`200%` base damage), and `+20%` movement speed.
- **Rogue Combo Fix**: *Smoke Bomb* & *Invisibility* now activate only when **Shadow Daggers** are equipped **with no armor worn**.
- **Blessings & Performance**: Declining a Blessing now rerolls future offers, added *Lord Blessing* and *All Cards* DEV toggles, and removed menu blur + added offscreen map caching for smooth 60 FPS UI and gameplay.
