# 🛒 Smart Shopping List for Home Assistant

[![Marketplace / HACS](https://img.shields.io/badge/HA%20Marketplace%20%2F%20HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> 🇫🇷 **[Lire la documentation en français (README.fr.md)](README.fr.md)**

Turn Home Assistant's built-in **Local To-do** integration into a complete, aisle-sorted shopping assistant — **no external server, no database, no Grocy, no cloud app required**.

<!-- Replace with your own screenshots before publishing! -->
<!-- ![Smart Shopping Card Screenshot](docs/screenshot-dashboard.png) -->

---

## ✨ Why this approach?

Most shopping list setups either stay too basic (a flat text list you have to re-type every week) or require maintaining a full external stack (Grocy, Bring, etc.).

This kit relies on one simple idea using **100% native Home Assistant Local To-do lists**:

1. **One list acts as both your product catalog AND your active shopping list (`todo.shopping`)**
   - Every product you ever buy lives in `todo.shopping` prefixed with a numbered supermarket aisle matching your real store layout (e.g. `01-Misc : Batteries 🔋` → `16-Frozen : Ice cream 🍨`).
   - **`completed`** = item stored in your catalog (not needed right now).
   - **`needs_action`** = item on your active shopping list.
   - Because the native `todo-list` card supports `display_order: alpha_asc` and `hide_completed: true`, your active shopping list is **automatically sorted in the exact order you walk through the store**.
2. **One zero-dependency Lovelace card (`custom:smart-shopping-card`)**
   - **🔍 Search tab**: accent-insensitive instant search, aisle dropdown, Weekly / Monthly frequency filter, 1-click toggle onto the active list, inline note editor (brand, quantity…), frequency cycling (`Occas.` → `Weekly` → `Monthly`), and quick-add for new products.
   - **🔁 Restock tab**: automatically suggests `Weekly` (≥ 7d) and `Monthly` (≥ 30d) items that are due for restock based on your actual purchase history.
   - **📊 Tracking tab**: purchase KPIs (7d / 30d / All), top most-bought items with average purchase interval, chronological purchase log, and **1-click CSV export**.
   - **🌍 Built-in EN / FR localization** (auto-detected from your Home Assistant language).
3. **Two ready-to-import Blueprints**
   - **Purchase Logger**: whenever you check an item off in the store, it is automatically archived into `todo.shopping_history` with today's date — summing same-day repeat purchases (`[qty:2]`, `[qty:3]`…) so restock intervals stay accurate (or optionally ignoring same-day duplicates).
   - **Geofenced Store Reminder**: notifies *only* the household member entering a supermarket zone if at least 1 item remains on the list, with a configurable cooldown (default 60 min) to avoid GPS drift duplicates and a button opening the shopping view directly.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Household Member] -->|"Search / Restock / +1 click"| Card["custom:smart-shopping-card"]
    Card <-->|"needs_action ↔ completed"| Main["todo.shopping<br/>(Catalog + Active List)"]
    Main -->|"alpha_asc + hide_completed"| Native["Native todo-list card<br/>(Sorted by store aisle)"]
    Main -->|"Item checked off"| BP1["Blueprint: Log Purchases"]
    BP1 -->|"Add with due_date"| Hist["todo.shopping_history<br/>(Purchase Journal)"]
    Hist -->|"Last purchase dates & KPIs"| Card
    Zone["zone.supermarket_*"] -->|"Person enters + count > 0"| BP2["Blueprint: Arrival Reminder"]
    BP2 -->|"Actionable notification"| Phone["HA Companion App"]
```

---

## 📦 Installation

### Step 1 — Create two Local To-do lists

In Home Assistant, go to **Settings → Devices & Services → Add Integration → Local To-do** and create two lists:
1. `Shopping` → `todo.shopping` (catalog + active list)
2. `Shopping History` → `todo.shopping_history` (purchase journal)

### Step 2 — Install the card via Home Assistant Marketplace (or HACS)

**Home Assistant 2026.11+ (native Marketplace):**
1. Open **Settings → Marketplace → ⋮ (top right) → Custom repositories**.
2. Add `https://github.com/Herve81100/ha-smart-shopping-list` with category **Dashboard**.
3. Search for **Smart Shopping Card**, click **Download**, and reload your browser *(Marketplace reads `hacs.json` and registers `/local/community/...` automatically)*.

**Home Assistant < 2026.11 (legacy HACS):**
- Same steps under **HACS → Frontend → ⋮ → Custom repositories** (category **Dashboard** / **Lovelace**).

*(Manual alternative: copy `smart-shopping-card.js` to `/config/www/` and add `/local/smart-shopping-card.js` as a JavaScript Module in **Settings → Dashboards → Resources**.)*

### Step 3 — Import the two Blueprints

1. **Log Purchases to History** — [`blueprints/automation/log_purchases.yaml`](blueprints/automation/log_purchases.yaml)

   [![Import Blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FHerve81100%2Fha-smart-shopping-list%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Flog_purchases.yaml)

2. **Supermarket Arrival Reminder** — [`blueprints/automation/supermarket_reminder.yaml`](blueprints/automation/supermarket_reminder.yaml)

   [![Import Blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FHerve81100%2Fha-smart-shopping-list%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fsupermarket_reminder.yaml)

### Step 4 — Add the Dashboard View

Copy-paste [`dashboards/shopping-view-en.yaml`](dashboards/shopping-view-en.yaml) (or [`dashboards/shopping-view-fr.yaml`](dashboards/shopping-view-fr.yaml)) into a new Lovelace **Sections** view and update the entity IDs if needed.

### Step 5 — Seed your product catalog (optional)

You can either add products progressively from the card's **Search** tab, or seed your list in seconds using one of the included starter catalogs ([`catalogs/catalog_en.csv`](catalogs/catalog_en.csv) or [`catalogs/catalog_fr.csv`](catalogs/catalog_fr.csv)):

> [!IMPORTANT]
> Pause your **Log Purchases** automation before running a bulk import so seeded items are not recorded as purchases.

```bash
python3 catalogs/import_catalog.py \
  --url http://homeassistant.local:8123 \
  --token YOUR_LONG_LIVED_ACCESS_TOKEN \
  --entity todo.shopping \
  --csv catalogs/catalog_en.csv
```

*(Add `--dry-run` first to preview the items before importing.)*

---

## ⚙️ Card Configuration

```yaml
type: custom:smart-shopping-card
entity: todo.shopping
history_entity: todo.shopping_history
title: Shopping — Search & Tracking
placeholder: Search an item (e.g. milk, lemon, pasta…)
language: en          # Optional: "en" or "fr" (auto-detected from HA by default)
max_results: 40       # Optional: max rows shown in search results
weekly_days: 7        # Optional: restock threshold for Weekly items
monthly_days: 30      # Optional: restock threshold for Monthly items
```

| Option | Required | Default | Description |
| --- | :---: | --- | --- |
| `entity` | Yes | — | Main `todo.*` entity (catalog + active list). |
| `history_entity` | No | `null` | Secondary `todo.*` entity storing purchase history. |
| `title` | No | Auto (localized) | Card header title. |
| `placeholder` | No | Auto (localized) | Search input placeholder. |
| `language` | No | Auto (`hass.language`) | Force `"en"` or `"fr"`. |
| `max_results` | No | `40` | Maximum items displayed in the search list. |
| `weekly_days` | No | `7` | Days before a `[Weekly]` / `[Hebdo]` item appears in **Restock**. |
| `monthly_days` | No | `30` | Days before a `[Monthly]` / `[Mensuel]` item appears in **Restock**. |
| `bulk_import_cutoff` | No | `null` | Optional ISO timestamp (`YYYY-MM-DDTHH:MM:SSZ`) if you want `completed` timestamps after that moment to also count as purchases. |

---

## 💡 Naming Convention for Aisle Sorting

Prefix items with a two-digit aisle number and a colon:

```text
01-Misc : Batteries 🔋
05-Drinks : Cola 🥤
09-Dairy : Eggs 🥚
15-Produce : Bananas 🍌
16-Frozen : Ice cream 🍨
```

The card automatically extracts every `NN-Name` prefix to populate the **Aisle** dropdown, and Home Assistant's native `todo-list` card (`display_order: alpha_asc`) keeps your active shopping list in exact walking order.

---

## 📄 License

MIT — feel free to use, adapt, and share!
