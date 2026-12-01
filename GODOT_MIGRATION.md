# Přechod projektu Knight's Path do Godot 4 (GDScript)

Tato příručka mapuje stávající modulární JavaScript architekturu (`D:\Game\js\`) přímo na scény, nody a skripty v **Godot 4**.

---

## 1. Mapování JS modulů → Godot 4 struktura

| Současný JS soubor | Ekvivalent v Godot 4 | Doporučený Node / Autoload |
|---|---|---|
| `data/game_balance.json` | `res://data/game_balance.json` | Načtení přes `FileAccess` + `JSON.parse_string()` při startu |
| `js/config.js` | `res://autoload/GameState.gd` | **Autoload Singleton** (`state`, staty hráče, vlastněné itemy, vlny) |
| `js/blessings.js` | `res://autoload/BlessingSystem.gd` | **Autoload / Resource** (komba, statusy, výpočet násobičů, spelly) |
| `js/waves_input.js` | `res://scenes/WaveManager.gd` + `Player.gd` | `WaveManager` (Timer pro spawn) + `InputMap` (`move_*`, `dash`, `ult`, `repair`) |
| `js/combat.js` | `Player.gd`, `Enemy.gd`, `Troop.gd`, `Projectile.gd` | `CharacterBody2D` (hráč/nepřátelé/vojáci), `Area2D` (projektily & GroundZones) |
| `js/render.js` | `AnimatedSprite2D` + `Sprite2D` + `_draw()` | 2D scéna světa + `Camera2D` se smoothingem |
| `js/ui.js` + `index.html` | `res://ui/HUD.tscn`, `ShopModal.tscn`, `BlessingModal.tscn` | `CanvasLayer` s `Control` nody (`ProgressBar`, `TextureRect`, `GridContainer`) |
| `js/audio.js` | `res://autoload/AudioManager.gd` | `AudioStreamPlayer` (`Music` + pool pro `SFX`) |

---

## 2. Doporučená stromová struktura hlavní scény (`MainWorld.tscn`)

```text
MainWorld (Node2D)
├── MapBackground (Sprite2D -> res://assets/map.jpg, roztaženo na 1920x1200)
├── CastleWalls (StaticBody2D -> CollisionShape2D pro 8 zdí + 4 věže)
├── Gates (Node2D -> 4× Gate.tscn [StaticBody2D + HP ProgressBar + Pasti])
├── GroundZones (Node2D -> PoisonCloud, SmokeBomb, ArrowSlow, FireWave [Area2D])
├── Troops (Node2D -> AlliedTroop.tscn [CharacterBody2D])
├── Enemies (Node2D -> Enemy.tscn [CharacterBody2D + AnimatedSprite2D/Sprite2D])
├── Player (CharacterBody2D + Camera2D [limit 0..1920, 0..1200])
│   ├── CapeSprite (Polygon2D / Sprite2D)
│   ├── HeroSprite (AnimatedSprite2D -> 4x4 SpriteFrames 128x128)
│   ├── ShieldPivot (Node2D -> ShieldSprite)
│   └── WeaponPivot (Node2D -> WeaponSprite + AnimationPlayer pro švih)
├── Projectiles (Node2D -> Projectile.tscn [Area2D])
└── UI (CanvasLayer)
    ├── HUD (Control)
    ├── ShopModal (Control)
    └── BlessingModal (Control)
```

---

## 3. Přenos grafických assetů (už jsou připravené!)

### Hrdina & Zbroje (`hero_*_sheet.png`)
Všech **8 sprite sheetů** (`hero_none_sheet.png`, `hero_sheet.png`, `hero_moldy_sheet.png`, `hero_armor_2_sheet.png`, `hero_armor_thorns_sheet.png`, `hero_armor_blood_coat_sheet.png`, `hero_armor_paladin_sheet.png`, `hero_armor_4_sheet.png`) má identickou mřížku:
- **Rozměr obrázku**: `512 × 512 px` (`4 sloupce × 4 řádky`)
- **Velikost políčka**: `128 × 128 px` (průhledné PNG)
- **Sloupce (směr)**: `0 = down`, `1 = up`, `2 = right`, `3 = left`
- **Řádky (animace chůze)**: `0..3` (4 snímky)
- V Godotu stačí v `SpriteFrames` nastavit **Hframes = 4, Vframes = 4** a `Texture Filter = Nearest` (ostrý pixel-art).

### Ikonky schopností (`icons/*.jpg`)
- Všech **25 ikonek** je sjednoceno na **`128 × 128 px`** (`icons/<id>.jpg`) – v Godotu se přímo přiřadí do `TextureButton.texture_normal` nebo `TextureRect.texture`.

### Nepřátelé (`enemy_*.png`)
- Mají průhledné pozadí, ve výchozím obrázku koukají **dolů (`+Y`)**, takže v GDScriptu stačí `rotation = velocity.angle() - PI / 2` (stejně jako v `render.js`).

---

## 4. Rychlá ukázka načtení dat v GDScript (`GameState.gd`)

```gdscript
extends Node

var balance: Dictionary = {}

func _ready() -> void:
    var file := FileAccess.open("res://data/game_balance.json", FileAccess.READ)
    if file:
        balance = JSON.parse_string(file.get_as_text())
```

Díky tomu, že v `combat.js` už není žádná přímá závislost na HTML DOMu (`repairPrompt` se předává přes `state`) a všechna čísla jsou v `data/game_balance.json`, přepis jednotlivých entit (`Player.gd`, `Enemy.gd`) do Godotu bude přímý překlad 1:1 bez hledání skrytých hodnot v UI.
