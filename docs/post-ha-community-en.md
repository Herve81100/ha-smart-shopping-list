# Community Posts (English) — Home Assistant Forum & Reddit

> **Before publishing**:
> 1. Push this repository to `https://github.com/Herve81100/ha-smart-shopping-list`.
> 2. Attach 2–3 clean screenshots (Search tab, Restock/Tracking tab, and the aisle-sorted active list on mobile).

---

## 1. Home Assistant Community Forum (`community.home-assistant.io` — *Share your Projects!*)

**Suggested title:**
`[Share] 100% Native Local To-do Smart Shopping List — Aisle sorting, instant catalog search, restock suggestions, purchase stats & geofenced reminders (HACS + Blueprints)`

**Post body:**

Hi everyone! 👋

I wanted to share our daily-driver **Smart Shopping List** setup for Home Assistant. The goal was to get a fast, supermarket-friendly shopping experience **without running any external server or cloud service (no Grocy, no Bring, no external DB)** — built purely on top of Home Assistant's native **Local To-do** integration.

*(📸 Insert screenshots here)*

### The core trick

Instead of re-typing groceries every week in random order:

1. **One `Local To-do` list (`todo.shopping`) acts as both your product catalog AND your active shopping list:**
   - Every product is prefixed with a 2-digit aisle number matching your store layout (`01-Misc : Batteries 🔋` → `09-Dairy : Eggs 🥚` → `16-Frozen : Ice cream 🍨`).
   - `completed` = stored in your catalog (not needed right now).
   - `needs_action` = on your active shopping list.
   - Using the native `todo-list` card with `display_order: alpha_asc` and `hide_completed: true`, your active shopping list automatically sorts itself **in the exact order you walk the supermarket**.

2. **One zero-dependency HACS card (`custom:smart-shopping-card`):**
   - **🔍 Search**: accent-insensitive instant search, dynamic aisle filter, Weekly/Monthly frequency chips, 1-click toggle onto the active list, inline notes (brand/qty), 1-click frequency cycling, and quick-add for new items.
   - **🔁 Restock**: automatically surfaces `Weekly` (≥ 7d) and `Monthly` (≥ 30d) items that are overdue based on your real purchase history.
   - **📊 Tracking**: 7d / 30d / All KPIs, most-bought items with average interval between purchases, chronological log, and 1-click CSV export.
   - Built-in **English & French** localization (auto-detected from HA).

3. **Two ready-to-import Blueprints:**
   - **Purchase Logger**: whenever an item is checked off in the store, it is logged into a second `todo.shopping_history` list with today's date (same-day deduplicated).
   - **Geofenced Store Reminder**: notifies *only* the household member who enters one of your supermarket zones (only if ≥ 1 item is left), with an actionable button opening the shopping view straight in the Companion App.

### Get it on GitHub (HACS + Blueprints + Starter Catalogs)

Everything — the HACS-compatible card, both Blueprints (with My HA 1-click import links), Sections dashboard YAML, starter CSV catalogs (EN & FR), and a zero-dependency Python importer — is open-source (MIT):

👉 **https://github.com/Herve81100/ha-smart-shopping-list**

Feedback, ideas, and PRs are very welcome!

---

## 2. Reddit (`r/homeassistant`) — Shorter visual post

**Suggested title:**
`Built a 100% native Local To-do Smart Shopping List in Home Assistant (aisle sorting, instant catalog search, "due to restock" suggestions, purchase stats & geofenced store reminders) — shared as HACS card + Blueprints`

**Caption / First comment:**

I didn't want to maintain Grocy or rely on a third-party cloud app just for groceries, so I built a workflow using only **2 native Local To-do lists**, **1 zero-dependency Lovelace card**, and **2 Blueprints**:

- **Catalog + Active list in one `Local To-do`**: all ~200 products live in `todo.shopping` prefixed by store aisle (`01-Misc` → `16-Frozen`). `completed` = in catalog, `needs_action` = on the active list. Native `todo-list` with `alpha_asc` sorts everything in walking order!
- **Custom card (`smart-shopping-card`)**: instant search, aisle & frequency filters, inline notes, **"Restock" tab** that reminds you of Weekly/Monthly essentials based on actual purchase history, plus stats & CSV export (EN/FR).
- **2 Blueprints**: auto-logs checked-off items into `todo.shopping_history` + sends a deep-linked notification *only* to the person arriving at a supermarket zone when items are pending.

GitHub (HACS custom repo + 1-click Blueprint imports + EN/FR starter catalogs):
👉 **https://github.com/Herve81100/ha-smart-shopping-list**
