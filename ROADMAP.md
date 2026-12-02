# Knight's Path — Development Roadmap & Progress Tracker

> **Current Version:** `v0.4.0` (HTML5 Canvas Prototype + Godot 4 Data Prep)  
> **Repository:** `https://github.com/konyasamuelg-hub/knight-elite`  
> **Goal:** Build a 100% hand-crafted, Steam-ready Castle Defense Action RPG — at your own pace, with clean checkpoints so you can pause and resume anytime.

---

## 1. ✅ Already Built & Working (Your Wins So Far!)

### Core Gameplay & Combat
- [x] **50-Wave Castle Defense Loop:** Progressive waves, Boss waves, courtyard defense, and victory/defeat states with wave retry.
- [x] **Fluid Combat Controls:** `WASD` movement, 360° cursor aiming, `[LMB]` attack, `[Q]/[E]` instant melee/ranged swap, `[RMB]` Heavy Cleave / Shield Block & Bash / Magic Spell, `[SHIFT]` movement spell, `[R]` Ultimate, `[H]` Healing Potion, `[F]` free gate repair, `[G]` troop stance (`Hold Gates` / `Follow Hero`).
- [x] **4 Upgradeable Gates & Traps:** Wooden → Oak → Stone → Steel → Runic gates, Wooden/Steel/Blood Spikes, Steam/Diamond Sawmills, Runic Mines, Castle Banners, and Tactical Minimap.
- [x] **Allied Garrison:** Hireable Soldiers, Elven Archers, Shieldbearers, Heavy Knights, and Archmages + group healing.
- [x] **Save/Load & DEV Panel:** `localStorage` auto-save/continue + `[§]` Dev Test Panel (gold, SP, god mode, wave jump, sprite test spawners).

### RPG Progression & Builds
- [x] **4-Branch Skill Tree (`5 → 3 → 1`):** **Combat**, **Agility**, **Magic**, and **Build** branches.
- [x] **3 Cross-Branch Hybrid Bridges:** *Power Dash*, *Nature's Bond (Druid Wolves)*, and *Runic Fortification*.
- [x] **Exclusive Phase 2 Paths & Phase 3 Capstones:** *Fencer/Crusher*, *Acrobat/Marksman*, *Archmage/Runesmith*, *Architect/Shieldwall* + *Battle Frenzy*, *Shadow Hunter*, *Cataclysm*, *Royal Citadel*.
- [x] **Dynamic Hero Titles & Gold Respec:** Automatic title updates in HUD/Armory + full point reset.
- [x] **Wave 10 / 25 / 40 Blessings & Secret Combos:** 3-card selection, decline rerolls, *Holy Enhance*, *Blood Lord*, *Thorns Tank*, *Rogue Smoke Bomb*, *Madness*, *Moldy Armor*, and *Blessing of the Lord*.

### UI, Architecture & Modular Hero Rig
- [x] **Full HD (`1920×1080`) Scaling:** Responsive zero-scrollbar layout across the HUD, Armory, Skill Tree, and Blessings.
- [x] **Unified Dark-Iron & Parchment UI:** Matching HUD orbs, top plaques, Boss HP bar, and 4-tab Armory (`Zbraně & Zbroj`, `Pevnost & Pasti`, `Najmout Vojsko`, `Strom Dovedností`).
- [x] **Icon-Only Skill Tree:** Curved SVG prerequisite connectors, phase dividers, and rich hover tooltips.
- [x] **Modular Top-Down Hero Rig:** Separate `hero_body` + articulated `hero_arm_left` / `hero_arm_right` with distinct **1H**, **1H + Shield**, **2H**, **Dual Daggers**, and **Ranged** grips.
- [x] **Godot 4 Migration Prep:** Exported `data/game_balance.json`, `data/skill_tree.json`, and architecture map in `GODOT_MIGRATION.md`.

---

## 2. 🎨 Art & Asset Replacement Checklist (Hand-Drawn / Steam-Safe)

Take your time here — even 1 sprite or icon per week is real progress. Keep all `.ase` source files inside `D:\Game\artwork\` so GitHub backs them up automatically.

### Weapons & Armory Icons (`32×32`)
- [x] **Rusted Sword** (`artwork/RustedSword.ase` → `icons/rusty_sword.png`)
- [ ] Remaining Melee Weapons (9): *Steel Broadsword, Shadow Daggers, Frost Blade, Battle Axe, Blood Thirst Knife, Paladin Hammer, Staff of Madness, Orcbane, Royal Halberd*
- [ ] Ranged Weapons (7): *Light Crossbow, Hunting Bow, Heavy Arbalest, Frost Bow, Repeater Crossbow, Multi-Ballista, Dragon Cannon*
- [ ] Armor, Shield & Potion Icons (8)
- [ ] Gate & Trap Icons (12) + Troop Icons (5)

### Characters & Animations (`48×48` / `64×64`)
- [x] **Base Hero Body & Left/Right Arms** (`MainCharacter-Body.ase`, `Leftarm.ase`, `Rightarm.ase`)
- [ ] Hero Armor Visual Variants (Leather, Chainmail, Thorns, Blood Coat, Paladin, Royal Elite, Moldy)
- [ ] 6 Enemy Types (Basic Orc, Crossbowman, Orc Rogue, Berserker, Armored Orc, Warlord Boss)
- [ ] 5 Allied Troop Sprites (optional if moving troops from canvas shapes to sprites)

### World, Tiling & UI Art
- [ ] **Learn & build `32×32` / `48×48` Tileset** (cobblestone variants, stone walls, wall corners, grass, dirt paths, props)
- [ ] **Custom `ui/parchment_bg.jpg`** hand-painted parchment texture
- [ ] **Skill Tree & Blessing Icons** (replace remaining placeholder `.jpg` icons in `icons/`)

### Audio (Required for Zero-AI Steam Survey)
- [ ] Replace `battle_music.mp3` & `prep_music.mp3` with human-composed / CC0 tracks
- [ ] Replace `sfx/*.mp3` monster/boss clips with human-recorded or CC0 SFX

---

## 3. 🚀 Future Milestones & Godot 4 Plan

### Phase A — Visual Overhaul & Big Map (HTML5 or Godot)
- [ ] **2× Larger Courtyard Map + 8 Gates:** Expand world map with 4 additional outer/flank gates and adjust wave pacing/hero speed.
- [ ] **100% Hand-Crafted Art Pass:** Zero AI images or audio left in the repo.

### Phase B — Godot 4 Migration (When Ready)
- [ ] Port `data/game_balance.json` & `data/skill_tree.json` into Godot 4 Autoloads (`GODOT_MIGRATION.md`).
- [ ] Build the 8-gate castle using Godot's **`TileMapLayer`** so rearranging walls/gates takes seconds.
- [ ] Add crisp pixel-art camera (`CanvasItem` Nearest filtering + Subpixel smoothing).

### Phase C — Steam Prep
- [ ] Full English / Czech localization toggle.
- [ ] Steamworks integration (Achievements, Cloud Saves, Controller/Keybind menu).
- [ ] Final Steam AI Disclosure audit (confirm 100% human-made assets).

---

## 4. 🔁 Quick Resume Guide (After Any Break)

1. **Play/Test immediately:** Open `D:\Game\index.html` in your browser and press **`F5`** (use **`[§]`** to open the DEV panel for instant gold/skill points/wave testing).
2. **Draw new art:** Save `.ase` files in `D:\Game\artwork\` (`32×32` for icons/weapons, `48×48` for characters/tiles).
3. **Save everything to GitHub:** Double-click **`D:\Game\sync_to_github.bat`** — it copies all changes (including `artwork/` and `ROADMAP.md`), commits, and pushes to GitHub automatically.
