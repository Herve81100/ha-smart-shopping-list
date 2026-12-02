/**
 * Smart Shopping Card for Home Assistant
 *
 * Turns a native Home Assistant Local To-do list into a full aisle-sorted
 * product catalog + smart shopping assistant (no external server required):
 * - Instant accent-insensitive search, aisle filter, frequency filter & quick add
 * - 1-click toggle between catalog (completed) and active list (needs_action)
 * - Per-item notes and frequency cycling (Occasional -> Weekly -> Monthly)
 * - "Due to restock" suggestions based on frequency & purchase history
 * - Purchase stats, top items with average interval, and CSV export
 * - Built-in English & French localization (auto-detected from HA language)
 *
 * License: MIT
 */

const CARD_VERSION = "1.1.0";

const TRANSLATIONS = {
  en: {
    locale: "en",
    csvSep: ",",
    csvHeader: "Date,Aisle,Item,Qty,Note",
    defaultTitle: "Shopping — Search & Tracking",
    defaultPlaceholder: "Search an item (e.g. milk, lemon, pasta…)",
    errMissingEntity: "Please define an entity (e.g. todo.shopping)",
    tabSearch: "Search",
    tabDue: "Restock",
    tabStats: "Tracking",
    clearTitle: "Clear",
    aisleAria: "Filter by aisle",
    allAisles: (n) => `All aisles (${n})`,
    allFreqs: "All frequencies",
    freqWeekly: "Weekly",
    freqMonthly: "Monthly",
    freqOccasionalShort: "Occas.",
    freqWeeklyTag: "Weekly",
    freqMonthlyTag: "Monthly",
    statsHeader: (active, total) => `${active} active · ${total} items`,
    freqCycleTitle: "Change frequency (Occasional → Weekly → Monthly)",
    noteEditTitle: "Edit note",
    notePlaceholder: "e.g. organic, preferred brand, x2…",
    pillActive: "✓ On list",
    pillAdd: "+ Add",
    searchHint: "Type an item (e.g. milk, lemon, pasta), pick an aisle, or filter Weekly / Monthly.",
    noMatchFor: (q, hasAisle) =>
      `No match for “${q}”.${hasAisle ? "" : " (Pick an aisle above to prefix it)"}`,
    noMatchFilter: "No items match this filter.",
    quickAddTitle: (preview) => `Add “${preview}” to active shopping list`,
    moreResults: (n) => `… and ${n} more results (refine your search)`,
    dueAllGood: "🎉 All your Weekly and Monthly items are up to date or already on your list!",
    dueHeader: (w, m) => `Weekly (≥ ${w}d) or Monthly (≥ ${m}d) items due for restock:`,
    dueNeverBought: (freq) => `${freq} · Not bought yet`,
    dueDaysAgo: (freq, d) => `${freq} · Last bought ${d}d ago`,
    periodWeek: "Week (7d)",
    periodMonth: "Month (30d)",
    periodAll: "All",
    csvCopied: "✅ CSV copied!",
    csvCopy: "📋 Copy CSV",
    kpiPurchases: (days) => `Purchases (${days ? `${days}d` : "total"})`,
    kpiDistinct: "Distinct items",
    kpiFreqs: "Weekly / Monthly",
    noPurchasesPeriod: "No purchases logged for this period.",
    topItemsTitle: "Most bought items",
    recentPurchasesTitle: "Recent purchases",
    noDate: "No date",
    dayShort: "d",
    cardName: "Smart Shopping Card",
    cardDescription:
      "Fast catalog search, Weekly/Monthly frequencies, restock suggestions, and purchase tracking for Local To-do.",
  },
  fr: {
    locale: "fr",
    csvSep: ";",
    csvHeader: "Date;Rayon;Article;Qté;Note",
    defaultTitle: "Courses — Recherche & Suivi",
    defaultPlaceholder: "Chercher un article (ex. lait, citron, pâtes…)",
    errMissingEntity: "Veuillez définir l'entité (ex. todo.courses)",
    tabSearch: "Recherche",
    tabDue: "À racheter",
    tabStats: "Suivi",
    clearTitle: "Effacer",
    aisleAria: "Filtrer par rayon",
    allAisles: (n) => `Tous les rayons (${n})`,
    allFreqs: "Toutes fréquences",
    freqWeekly: "Hebdo",
    freqMonthly: "Mensuel",
    freqOccasionalShort: "Occas.",
    freqWeeklyTag: "Hebdo",
    freqMonthlyTag: "Mensuel",
    statsHeader: (active, total) => `${active} en cours · ${total} articles`,
    freqCycleTitle: "Changer la fréquence (Occas. → Hebdo → Mensuel)",
    noteEditTitle: "Modifier la note",
    notePlaceholder: "Ex. bio, marque préférée, x2…",
    pillActive: "✓ En cours",
    pillAdd: "+ Ajouter",
    searchHint: "Tapez un article (ex. lait, citron, pâtes), choisissez un rayon ou filtrez Hebdo / Mensuel.",
    noMatchFor: (q, hasAisle) =>
      `Aucun résultat pour « ${q} ».${hasAisle ? "" : " (Sélectionnez un rayon ci-dessus pour le préfixer)"}`,
    noMatchFilter: "Aucun article dans ce filtre.",
    quickAddTitle: (preview) => `Ajouter « ${preview} » aux courses en cours`,
    moreResults: (n) => `… et ${n} autres résultats (affinez votre recherche)`,
    dueAllGood: "🎉 Tous vos articles Hebdo et Mensuel sont à jour ou déjà sur la liste !",
    dueHeader: (w, m) => `Articles Hebdo (≥ ${w} j) ou Mensuel (≥ ${m} j) à renouveler :`,
    dueNeverBought: (freq) => `${freq} · Pas encore acheté`,
    dueDaysAgo: (freq, d) => `${freq} · Dernier achat il y a ${d} j`,
    periodWeek: "Semaine (7 j)",
    periodMonth: "Mois (30 j)",
    periodAll: "Tout",
    csvCopied: "✅ CSV copié !",
    csvCopy: "📋 Copier CSV",
    kpiPurchases: (days) => `Achats (${days ? `${days} j` : "total"})`,
    kpiDistinct: "Articles distincts",
    kpiFreqs: "Hebdo / Mensuel",
    noPurchasesPeriod: "Aucun achat enregistré sur cette période.",
    topItemsTitle: "Articles les plus achetés",
    recentPurchasesTitle: "Derniers achats",
    noDate: "Sans date",
    dayShort: " j",
    cardName: "Courses — Recherche & Suivi",
    cardDescription:
      "Recherche rapide, fréquences Hebdo/Mensuel, suggestions à racheter et suivi des achats.",
  },
};

const FREQ_TAG_REGEX = /\[(hebdo|weekly|mensuel|monthly)\]/gi;

class SmartShoppingCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._items = [];
    this._history = [];
    this._tab = "search";
    this._query = "";
    this._rayon = "";
    this._freqFilter = ""; // "" | "weekly" | "monthly"
    this._periodDays = 30;
    this._unsubMain = null;
    this._unsubHist = null;
    this._subMainEnt = null;
    this._subHistEnt = null;
    this._editingUid = null;
    this._busy = new Set();
    this._copiedMsg = false;
    this._rendered = false;
    this._renderedLang = null;
  }

  static getStubConfig() {
    return {
      entity: "todo.shopping",
      history_entity: "todo.shopping_history",
    };
  }

  setConfig(config) {
    if (!config || !config.entity) {
      throw new Error(TRANSLATIONS.en.errMissingEntity);
    }
    this._config = {
      history_entity: null,
      title: null,
      placeholder: null,
      language: null, // "fr" | "en" | null (auto from hass.language)
      max_results: 40,
      weekly_days: 7,
      monthly_days: 30,
      bulk_import_cutoff: null, // Optional ISO timestamp to ignore initial catalog bulk import
      ...config,
    };
    if (this._rendered) {
      if (this._getLang() !== this._renderedLang) this._renderShell();
      else this._updateView();
    }
    if (this._hass) this._ensureSubscriptions();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._rendered || this._getLang() !== this._renderedLang) {
      this._renderShell();
    }
    this._ensureSubscriptions();
  }

  connectedCallback() {
    if (this._hass) this._ensureSubscriptions();
  }

  disconnectedCallback() {
    this._unsubAll();
  }

  _getLang() {
    const cfg = (this._config.language || "").toLowerCase();
    if (cfg === "fr" || cfg === "en") return cfg;
    const haLang = (this._hass && (this._hass.language || this._hass.locale?.language)) || "en";
    return haLang.toLowerCase().startsWith("fr") ? "fr" : "en";
  }

  _t() {
    return TRANSLATIONS[this._getLang()] || TRANSLATIONS.en;
  }

  _unsubAll() {
    for (const k of ["_unsubMain", "_unsubHist"]) {
      if (this[k]) {
        try { this[k](); } catch (_) {}
        this[k] = null;
      }
    }
    this._subMainEnt = null;
    this._subHistEnt = null;
  }

  async _ensureSubscriptions() {
    if (!this._hass || !this._hass.connection) return;
    if (this._config.entity && this._subMainEnt !== this._config.entity) {
      if (this._unsubMain) { try { this._unsubMain(); } catch (_) {} this._unsubMain = null; }
      this._subMainEnt = this._config.entity;
      this._unsubMain = await this._subTodo(this._config.entity, (items) => {
        this._items = items;
        this._updateView();
      });
    }
    const histEnt = this._config.history_entity;
    if (histEnt && this._hass.states[histEnt] && this._subHistEnt !== histEnt) {
      if (this._unsubHist) { try { this._unsubHist(); } catch (_) {} this._unsubHist = null; }
      this._subHistEnt = histEnt;
      this._unsubHist = await this._subTodo(histEnt, (items) => {
        this._history = items;
        this._updateView();
      });
    }
  }

  async _subTodo(entity, onItems) {
    try {
      return await this._hass.connection.subscribeMessage(
        (msg) => { if (msg && Array.isArray(msg.items)) onItems(msg.items); },
        { type: "todo/item/subscribe", entity_id: entity }
      );
    } catch (_) {
      try {
        const res = await this._hass.callWS({ type: "todo/item/list", entity_id: entity });
        if (res && Array.isArray(res.items)) onItems(res.items);
      } catch (_) {}
      return null;
    }
  }

  _norm(str) {
    return (str || "")
      .toLowerCase()
      .replace(/œ/g, "oe")
      .replace(/æ/g, "ae")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  _esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  _parseDesc(desc) {
    const raw = (desc || "").trim();
    let freq = ""; // "" | "weekly" | "monthly"
    if (/\[(hebdo|weekly)\]/i.test(raw)) freq = "weekly";
    else if (/\[(mensuel|monthly)\]/i.test(raw)) freq = "monthly";
    const note = raw.replace(FREQ_TAG_REGEX, "").trim();
    return { freq, note };
  }

  _parseHistoryDesc(desc) {
    const raw = (desc || "").trim();
    const m = raw.match(/\[qty:(\d+)\]/i);
    const qty = m ? Math.max(1, parseInt(m[1], 10) || 1) : 1;
    const note = raw.replace(/\[qty:\d+\]/gi, "").trim();
    return { qty, note };
  }

  _buildDesc(freq, note) {
    const t = this._t();
    const clean = (note || "").replace(FREQ_TAG_REGEX, "").trim();
    const tag = freq === "weekly" ? t.freqWeeklyTag : freq === "monthly" ? t.freqMonthlyTag : "";
    if (tag && clean) return `[${tag}] ${clean}`;
    if (tag) return `[${tag}]`;
    return clean;
  }

  _freqLabel(freq) {
    const t = this._t();
    if (freq === "weekly") return t.freqWeekly;
    if (freq === "monthly") return t.freqMonthly;
    return t.freqOccasionalShort;
  }

  _getRayons() {
    const locale = this._t().locale;
    const set = new Set();
    for (const it of this._items) {
      const m = (it.summary || "").match(/^(\d{2}-[^:]+?)\s*:/);
      if (m) set.add(m[1].trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, locale));
  }

  _getLastPurchaseMap() {
    const map = new Map();
    for (const h of this._history) {
      const d = h.due ? Date.parse(h.due + "T12:00:00") : (h.completed ? Date.parse(h.completed) : NaN);
      if (!isNaN(d)) {
        const prev = map.get(h.summary) || 0;
        if (d > prev) map.set(h.summary, d);
      }
    }

    const cutoffTs = this._config.bulk_import_cutoff
      ? Date.parse(this._config.bulk_import_cutoff)
      : NaN;
    const useCompletedFallback = !this._config.history_entity || !isNaN(cutoffTs);

    if (useCompletedFallback) {
      for (const it of this._items) {
        if (it.completed) {
          const d = Date.parse(it.completed);
          if (!isNaN(d) && (isNaN(cutoffTs) || d > cutoffTs)) {
            const prev = map.get(it.summary) || 0;
            if (d > prev) map.set(it.summary, d);
          }
        }
      }
    }
    return map;
  }

  _getDueSuggestions() {
    const locale = this._t().locale;
    const now = Date.now();
    const lastMap = this._getLastPurchaseMap();
    const weeklyDays = Number(this._config.weekly_days) || 7;
    const monthlyDays = Number(this._config.monthly_days) || 30;
    const out = [];
    for (const it of this._items) {
      if (it.status === "needs_action") continue;
      const { freq } = this._parseDesc(it.description);
      if (!freq) continue;
      const targetDays = freq === "weekly" ? weeklyDays : monthlyDays;
      const lastTs = lastMap.get(it.summary) || 0;
      const daysSince = lastTs ? Math.floor((now - lastTs) / 86400000) : null;
      const isDue = daysSince === null || daysSince >= targetDays;
      if (isDue) {
        out.push({
          item: it,
          freq,
          targetDays,
          daysSince,
          overdue: daysSince === null ? 0 : daysSince - targetDays,
        });
      }
    }
    out.sort((a, b) => {
      if ((a.daysSince === null) !== (b.daysSince === null)) return a.daysSince === null ? 1 : -1;
      if (b.overdue !== a.overdue) return b.overdue - a.overdue;
      return (a.item.summary || "").localeCompare(b.item.summary || "", locale);
    });
    return out;
  }

  _renderShell() {
    const t = this._t();
    this._rendered = true;
    this._renderedLang = this._getLang();

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { padding: 14px 16px 12px; border-radius: var(--ha-card-border-radius, 12px); }
        .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
        .title { font-size: 1rem; font-weight: 600; color: var(--primary-text-color); display: flex; align-items: center; gap: 6px; }
        .stats { font-size: 0.78rem; color: var(--secondary-text-color); white-space: nowrap; }
        .tabs { display: flex; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
        .tab {
          flex: 1 1 auto;
          border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
          background: var(--secondary-background-color, rgba(127,127,127,0.08));
          color: var(--primary-text-color);
          border-radius: 10px; padding: 7px 10px; font-size: 0.84rem; font-weight: 600;
          cursor: pointer; font-family: inherit;
          display: flex; align-items: center; justify-content: center; gap: 5px;
        }
        .tab.active { background: var(--primary-color, #03a9f4); border-color: var(--primary-color, #03a9f4); color: #fff; }
        .badge { background: rgba(0,0,0,0.2); border-radius: 999px; padding: 1px 6px; font-size: 0.72rem; }
        .tab:not(.active) .badge { background: rgba(46,125,50,0.18); color: var(--primary-text-color); }
        .controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
        .search-wrap { position: relative; flex: 1 1 190px; display: flex; align-items: center; }
        .search-icon { position: absolute; left: 11px; font-size: 0.92rem; pointer-events: none; opacity: 0.7; }
        input.search {
          width: 100%; box-sizing: border-box; padding: 9px 32px 9px 34px;
          border-radius: 10px; border: 1px solid var(--divider-color, rgba(127,127,127,0.35));
          background: var(--secondary-background-color, rgba(127,127,127,0.08));
          color: var(--primary-text-color); font-size: 0.94rem; outline: none; font-family: inherit;
        }
        input.search:focus { border-color: var(--primary-color, #03a9f4); }
        .clear-btn {
          position: absolute; right: 6px; border: none; background: transparent;
          color: var(--secondary-text-color); font-size: 1rem; cursor: pointer;
          padding: 4px 6px; border-radius: 6px; display: none;
        }
        .clear-btn.show { display: block; }
        select.sel {
          flex: 0 1 165px; max-width: 100%; padding: 9px 10px; border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(127,127,127,0.35));
          background: var(--secondary-background-color, rgba(127,127,127,0.08));
          color: var(--primary-text-color); font-size: 0.85rem; font-family: inherit; outline: none;
        }
        .chips { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; align-items: center; }
        .chip {
          border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
          background: transparent; color: var(--secondary-text-color);
          border-radius: 999px; padding: 4px 10px; font-size: 0.78rem; font-weight: 600;
          cursor: pointer; font-family: inherit;
        }
        .chip.active { background: #2e7d32; border-color: #2e7d32; color: #fff; }
        .hint { margin-top: 8px; font-size: 0.8rem; color: var(--secondary-text-color); }
        .results { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; max-height: 380px; overflow-y: auto; padding-right: 2px; }
        .row {
          display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 10px;
          border: 1px solid var(--divider-color, rgba(127,127,127,0.22));
          background: var(--card-background-color, transparent);
        }
        .row.active { border-color: rgba(46,125,50,0.55); background: rgba(46,125,50,0.10); }
        .row.busy { opacity: 0.55; pointer-events: none; }
        .row-main { flex: 1; min-width: 0; cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
        .item-name { font-size: 0.9rem; color: var(--primary-text-color); word-break: break-word; }
        .item-sub { font-size: 0.76rem; color: var(--secondary-text-color); }
        .freq-btn {
          flex-shrink: 0; border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
          background: transparent; color: var(--secondary-text-color);
          border-radius: 999px; padding: 3px 8px; font-size: 0.72rem; font-weight: 600;
          cursor: pointer; font-family: inherit;
        }
        .freq-btn.weekly { border-color: #ef6c00; color: #ef6c00; background: rgba(239,108,0,0.10); }
        .freq-btn.monthly { border-color: #1565c0; color: #1976d2; background: rgba(25,118,210,0.10); }
        .pill {
          flex-shrink: 0; border: none; border-radius: 999px; padding: 5px 10px;
          font-size: 0.76rem; font-weight: 600; cursor: pointer; font-family: inherit;
        }
        .pill.add { background: var(--primary-color, #03a9f4); color: #fff; }
        .pill.added { background: #2e7d32; color: #fff; }
        .note-btn {
          flex-shrink: 0; border: 1px solid var(--divider-color, rgba(127,127,127,0.3));
          background: transparent; color: var(--secondary-text-color);
          border-radius: 8px; padding: 4px 7px; font-size: 0.8rem; cursor: pointer;
        }
        .note-editor { display: flex; gap: 6px; margin-top: 2px; width: 100%; }
        .note-input {
          flex: 1; padding: 6px 8px; border-radius: 8px;
          border: 1px solid var(--primary-color, #03a9f4);
          background: var(--secondary-background-color, rgba(127,127,127,0.08));
          color: var(--primary-text-color); font-size: 0.84rem; font-family: inherit;
        }
        .note-save {
          border: none; border-radius: 8px; padding: 6px 10px; background: #2e7d32;
          color: #fff; font-size: 0.8rem; font-weight: 600; cursor: pointer;
        }
        .empty-box {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 10px 12px; border-radius: 10px;
          border: 1px dashed var(--divider-color, rgba(127,127,127,0.45));
          font-size: 0.86rem; color: var(--secondary-text-color);
        }
        .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 8px; }
        .kpi { background: var(--secondary-background-color, rgba(127,127,127,0.08)); border-radius: 10px; padding: 8px 10px; text-align: center; }
        .kpi-val { font-size: 1.15rem; font-weight: 700; color: var(--primary-text-color); }
        .kpi-lbl { font-size: 0.72rem; color: var(--secondary-text-color); }
        .sec-title {
          font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em;
          color: var(--secondary-text-color); margin: 12px 0 6px;
        }
        .hist-date { font-size: 0.76rem; font-weight: 700; color: var(--primary-color, #03a9f4); margin-top: 6px; }
        .stat-row {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 6px 10px; border-radius: 8px;
          background: var(--secondary-background-color, rgba(127,127,127,0.06));
          font-size: 0.85rem;
        }
        .stat-meta { font-size: 0.76rem; color: var(--secondary-text-color); white-space: nowrap; }
        .bar-actions { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap; }
        .more-note { text-align: center; font-size: 0.78rem; color: var(--secondary-text-color); padding: 4px 0; }
      </style>
      <ha-card>
        <div class="top">
          <div class="title">🛒 <span class="title-text"></span></div>
          <div class="stats"></div>
        </div>
        <div class="tabs">
          <button class="tab" data-tab="search" type="button">🔍 ${this._esc(t.tabSearch)}</button>
          <button class="tab" data-tab="due" type="button">🔁 ${this._esc(t.tabDue)} <span class="badge due-badge">0</span></button>
          <button class="tab" data-tab="stats" type="button">📊 ${this._esc(t.tabStats)} <span class="badge hist-badge">0</span></button>
        </div>
        <div class="panel-search">
          <div class="controls">
            <div class="search-wrap">
              <span class="search-icon">🔎</span>
              <input class="search" type="text" autocomplete="off" />
              <button class="clear-btn" type="button" title="${this._esc(t.clearTitle)}">✕</button>
            </div>
            <select class="sel rayon" aria-label="${this._esc(t.aisleAria)}"></select>
          </div>
          <div class="chips freq-chips">
            <button class="chip" data-freq="" type="button">${this._esc(t.allFreqs)}</button>
            <button class="chip" data-freq="weekly" type="button">🔁 ${this._esc(t.freqWeekly)}</button>
            <button class="chip" data-freq="monthly" type="button">📅 ${this._esc(t.freqMonthly)}</button>
          </div>
          <div class="hint"></div>
          <div class="results search-results"></div>
        </div>
        <div class="panel-due" style="display:none"></div>
        <div class="panel-stats" style="display:none"></div>
      </ha-card>
    `;

    const root = this.shadowRoot;
    root.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._tab = btn.dataset.tab;
        this._editingUid = null;
        this._updateView();
      });
    });

    const input = root.querySelector("input.search");
    const clearBtn = root.querySelector(".clear-btn");
    const select = root.querySelector("select.rayon");
    input.value = this._query;

    input.addEventListener("input", (e) => {
      this._query = e.target.value;
      this._editingUid = null;
      this._updateView();
    });
    clearBtn.addEventListener("click", () => {
      this._query = "";
      input.value = "";
      this._editingUid = null;
      this._updateView();
      input.focus();
    });
    select.addEventListener("change", (e) => {
      this._rayon = e.target.value;
      this._editingUid = null;
      this._updateView();
    });
    root.querySelectorAll(".freq-chips .chip").forEach((ch) => {
      ch.addEventListener("click", () => {
        this._freqFilter = ch.dataset.freq;
        this._updateView();
      });
    });

    this._updateView();
  }

  async _toggleItem(item) {
    if (!this._hass || !item) return;
    const key = item.uid || item.summary;
    if (this._busy.has(key)) return;
    const nextStatus = item.status === "needs_action" ? "completed" : "needs_action";
    this._busy.add(key);
    this._updateView();
    try {
      await this._hass.callService(
        "todo",
        "update_item",
        { item: key, status: nextStatus },
        { entity_id: this._config.entity }
      );
    } finally {
      this._busy.delete(key);
      this._updateView();
    }
  }

  async _cycleFreq(item) {
    if (!this._hass || !item) return;
    const key = item.uid || item.summary;
    if (this._busy.has(key)) return;
    const { freq, note } = this._parseDesc(item.description);
    const nextFreq = freq === "" ? "weekly" : freq === "weekly" ? "monthly" : "";
    const newDesc = this._buildDesc(nextFreq, note);
    this._busy.add(key);
    this._updateView();
    try {
      await this._hass.callService(
        "todo",
        "update_item",
        { item: key, description: newDesc },
        { entity_id: this._config.entity }
      );
    } finally {
      this._busy.delete(key);
      this._updateView();
    }
  }

  async _saveNote(item, noteText) {
    if (!this._hass || !item) return;
    const key = item.uid || item.summary;
    const { freq } = this._parseDesc(item.description);
    const newDesc = this._buildDesc(freq, noteText);
    this._busy.add(key);
    this._editingUid = null;
    this._updateView();
    try {
      await this._hass.callService(
        "todo",
        "update_item",
        { item: key, description: newDesc },
        { entity_id: this._config.entity }
      );
    } finally {
      this._busy.delete(key);
      this._updateView();
    }
  }

  async _quickAdd(text) {
    if (!this._hass || !text.trim()) return;
    const label = this._rayon ? `${this._rayon} : ${text.trim()}` : text.trim();
    const data = { item: label };
    if (this._freqFilter) data.description = this._buildDesc(this._freqFilter, "");
    await this._hass.callService("todo", "add_item", data, { entity_id: this._config.entity });
    this._query = "";
    const input = this.shadowRoot.querySelector("input.search");
    if (input) input.value = "";
    this._updateView();
  }

  _copyCsv() {
    const t = this._t();
    const sep = t.csvSep;
    const lines = [t.csvHeader];
    const sorted = [...this._history].sort((a, b) => (b.due || "").localeCompare(a.due || ""));
    const escCell = (v) => {
      const s = String(v ?? "");
      if (s.includes(sep) || s.includes('"') || s.includes("\n")) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    for (const h of sorted) {
      const m = (h.summary || "").match(/^(\d{2}-[^:]+?)\s*:\s*(.*)$/);
      const rayon = m ? m[1] : "";
      const art = m ? m[2] : (h.summary || "");
      const { qty, note } = this._parseHistoryDesc(h.description);
      lines.push([h.due || "", rayon, art, String(qty), note].map(escCell).join(sep));
    }
    const csv = lines.join("\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(csv).then(() => {
        this._copiedMsg = true;
        this._updateView();
        setTimeout(() => { this._copiedMsg = false; this._updateView(); }, 2500);
      }).catch(() => {});
    }
  }

  _updateView() {
    if (!this._rendered) return;
    const t = this._t();
    const root = this.shadowRoot;
    root.querySelector(".title-text").textContent = this._config.title || t.defaultTitle;

    const activeCount = this._items.filter((i) => i.status === "needs_action").length;
    root.querySelector(".stats").textContent = t.statsHeader(activeCount, this._items.length);

    const dueList = this._getDueSuggestions();
    root.querySelector(".due-badge").textContent = String(dueList.length);
    root.querySelector(".hist-badge").textContent = String(this._history.length);

    root.querySelectorAll(".tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === this._tab);
    });

    const pSearch = root.querySelector(".panel-search");
    const pDue = root.querySelector(".panel-due");
    const pStats = root.querySelector(".panel-stats");
    pSearch.style.display = this._tab === "search" ? "block" : "none";
    pDue.style.display = this._tab === "due" ? "block" : "none";
    pStats.style.display = this._tab === "stats" ? "block" : "none";

    if (this._tab === "search") this._renderSearchPanel();
    else if (this._tab === "due") this._renderDuePanel(dueList);
    else this._renderStatsPanel();
  }

  _renderItemRow(container, item, extraSub = "") {
    const t = this._t();
    const key = item.uid || item.summary;
    const isActive = item.status === "needs_action";
    const { freq, note } = this._parseDesc(item.description);
    const row = document.createElement("div");
    row.className = `row${isActive ? " active" : ""}${this._busy.has(key) ? " busy" : ""}`;

    const main = document.createElement("div");
    main.className = "row-main";
    const subParts = [];
    if (note) subParts.push(`📝 ${this._esc(note)}`);
    if (extraSub) subParts.push(this._esc(extraSub));
    main.innerHTML = `
      <span class="item-name">${this._esc(item.summary)}</span>
      ${subParts.length ? `<span class="item-sub">${subParts.join(" · ")}</span>` : ""}
    `;
    main.addEventListener("click", () => this._toggleItem(item));

    const fBtn = document.createElement("button");
    fBtn.type = "button";
    fBtn.className = `freq-btn ${freq}`;
    fBtn.textContent = this._freqLabel(freq);
    fBtn.title = t.freqCycleTitle;
    fBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this._cycleFreq(item);
    });

    const noteBtn = document.createElement("button");
    noteBtn.type = "button";
    noteBtn.className = "note-btn";
    noteBtn.textContent = "✎";
    noteBtn.title = t.noteEditTitle;
    noteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this._editingUid = this._editingUid === key ? null : key;
      this._updateView();
    });

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = `pill ${isActive ? "added" : "add"}`;
    pill.textContent = isActive ? t.pillActive : t.pillAdd;
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      this._toggleItem(item);
    });

    row.appendChild(main);
    row.appendChild(fBtn);
    row.appendChild(noteBtn);
    row.appendChild(pill);
    container.appendChild(row);

    if (this._editingUid === key) {
      const ed = document.createElement("div");
      ed.className = "note-editor";
      ed.innerHTML = `
        <input class="note-input" type="text" value="${this._esc(note)}" placeholder="${this._esc(t.notePlaceholder)}" />
        <button class="note-save" type="button">OK</button>
      `;
      const nInput = ed.querySelector("input");
      const save = () => this._saveNote(item, nInput.value);
      ed.querySelector("button").addEventListener("click", save);
      nInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") save();
        if (ev.key === "Escape") { this._editingUid = null; this._updateView(); }
      });
      container.appendChild(ed);
      setTimeout(() => nInput.focus(), 0);
    }
  }

  _renderSearchPanel() {
    const t = this._t();
    const root = this.shadowRoot;
    const input = root.querySelector("input.search");
    input.placeholder = this._config.placeholder || t.defaultPlaceholder;
    root.querySelector(".clear-btn").classList.toggle("show", this._query.length > 0);

    const select = root.querySelector("select.rayon");
    const rayons = this._getRayons();
    const expectedSig = `${t.locale}|${rayons.join("|")}`;
    if (select.dataset.sig !== expectedSig) {
      select.dataset.sig = expectedSig;
      select.innerHTML =
        `<option value="">${this._esc(t.allAisles(rayons.length))}</option>` +
        rayons.map((r) => `<option value="${this._esc(r)}">${this._esc(r)}</option>`).join("");
      select.value = this._rayon;
    }

    root.querySelectorAll(".freq-chips .chip").forEach((ch) => {
      ch.classList.toggle("active", ch.dataset.freq === this._freqFilter);
    });

    const hintEl = root.querySelector(".hint");
    const resultsEl = root.querySelector(".search-results");
    const qNorm = this._norm(this._query.trim());

    if (!qNorm && !this._rayon && !this._freqFilter) {
      hintEl.textContent = t.searchHint;
      hintEl.style.display = "block";
      resultsEl.innerHTML = "";
      return;
    }

    const tokens = qNorm ? qNorm.split(/\s+/).filter(Boolean) : [];
    const matched = this._items
      .filter((it) => {
        const sum = it.summary || "";
        if (this._rayon && !sum.startsWith(this._rayon)) return false;
        const { freq } = this._parseDesc(it.description);
        if (this._freqFilter && freq !== this._freqFilter) return false;
        if (tokens.length === 0) return true;
        const hay = this._norm(`${sum} ${it.description || ""}`);
        return tokens.every((tok) => hay.includes(tok));
      })
      .sort((a, b) => (a.summary || "").localeCompare(b.summary || "", t.locale));

    hintEl.style.display = "none";
    resultsEl.innerHTML = "";

    if (matched.length === 0) {
      const div = document.createElement("div");
      div.className = "empty-box";
      const qTxt = this._query.trim();
      const preview = this._rayon && qTxt ? `${this._rayon} : ${qTxt}` : qTxt;
      div.innerHTML = `
        <span>${qTxt ? this._esc(t.noMatchFor(qTxt, Boolean(this._rayon))) : this._esc(t.noMatchFilter)}</span>
        <button class="pill add" type="button">${this._esc(t.pillAdd)}</button>
      `;
      const btn = div.querySelector("button");
      if (!qTxt) btn.style.display = "none";
      else {
        btn.title = t.quickAddTitle(preview);
        btn.addEventListener("click", () => this._quickAdd(this._query));
      }
      resultsEl.appendChild(div);
      return;
    }

    const limit = this._config.max_results || 40;
    for (const item of matched.slice(0, limit)) {
      this._renderItemRow(resultsEl, item);
    }
    if (matched.length > limit) {
      const more = document.createElement("div");
      more.className = "more-note";
      more.textContent = t.moreResults(matched.length - limit);
      resultsEl.appendChild(more);
    }
  }

  _renderDuePanel(dueList) {
    const t = this._t();
    const panel = this.shadowRoot.querySelector(".panel-due");
    panel.innerHTML = "";

    if (dueList.length === 0) {
      panel.innerHTML = `<div class="empty-box"><span>${this._esc(t.dueAllGood)}</span></div>`;
      return;
    }

    const weeklyDays = Number(this._config.weekly_days) || 7;
    const monthlyDays = Number(this._config.monthly_days) || 30;
    const bar = document.createElement("div");
    bar.className = "bar-actions";
    bar.innerHTML = `
      <span class="hint" style="margin:0">${this._esc(t.dueHeader(weeklyDays, monthlyDays))}</span>
    `;
    panel.appendChild(bar);

    const list = document.createElement("div");
    list.className = "results";
    for (const entry of dueList) {
      const fLbl = this._freqLabel(entry.freq);
      const sub = entry.daysSince === null
        ? t.dueNeverBought(fLbl)
        : t.dueDaysAgo(fLbl, entry.daysSince);
      this._renderItemRow(list, entry.item, sub);
    }
    panel.appendChild(list);
  }

  _renderStatsPanel() {
    const t = this._t();
    const panel = this.shadowRoot.querySelector(".panel-stats");
    panel.innerHTML = "";

    const bar = document.createElement("div");
    bar.className = "bar-actions";
    bar.innerHTML = `
      <div class="chips" style="margin:0">
        <button class="chip ${this._periodDays === 7 ? "active" : ""}" data-p="7" type="button">${this._esc(t.periodWeek)}</button>
        <button class="chip ${this._periodDays === 30 ? "active" : ""}" data-p="30" type="button">${this._esc(t.periodMonth)}</button>
        <button class="chip ${this._periodDays === 0 ? "active" : ""}" data-p="0" type="button">${this._esc(t.periodAll)}</button>
      </div>
      <button class="chip" data-copy="1" type="button">${this._esc(this._copiedMsg ? t.csvCopied : t.csvCopy)}</button>
    `;
    bar.querySelectorAll("[data-p]").forEach((b) => {
      b.addEventListener("click", () => {
        this._periodDays = Number(b.dataset.p);
        this._updateView();
      });
    });
    bar.querySelector("[data-copy]").addEventListener("click", () => this._copyCsv());
    panel.appendChild(bar);

    const now = Date.now();
    const cutoff = this._periodDays > 0 ? now - this._periodDays * 86400000 : 0;
    const filtered = this._history.filter((h) => {
      if (!cutoff) return true;
      const ts = h.due ? Date.parse(h.due + "T12:00:00") : 0;
      return ts >= cutoff;
    });

    const weeklyCount = this._items.filter((i) => this._parseDesc(i.description).freq === "weekly").length;
    const monthlyCount = this._items.filter((i) => this._parseDesc(i.description).freq === "monthly").length;
    const distinct = new Set(filtered.map((h) => h.summary)).size;
    const totalUnits = filtered.reduce((acc, h) => acc + this._parseHistoryDesc(h.description).qty, 0);

    const kpis = document.createElement("div");
    kpis.className = "kpis";
    kpis.innerHTML = `
      <div class="kpi"><div class="kpi-val">${totalUnits}</div><div class="kpi-lbl">${this._esc(t.kpiPurchases(this._periodDays))}</div></div>
      <div class="kpi"><div class="kpi-val">${distinct}</div><div class="kpi-lbl">${this._esc(t.kpiDistinct)}</div></div>
      <div class="kpi"><div class="kpi-val">${weeklyCount} / ${monthlyCount}</div><div class="kpi-lbl">${this._esc(t.kpiFreqs)}</div></div>
    `;
    panel.appendChild(kpis);

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-box";
      empty.style.marginTop = "10px";
      empty.innerHTML = `<span>${this._esc(t.noPurchasesPeriod)}</span>`;
      panel.appendChild(empty);
      return;
    }

    const byItem = new Map();
    for (const h of filtered) {
      const entry = byItem.get(h.summary) || { count: 0, dates: [] };
      const { qty } = this._parseHistoryDesc(h.description);
      entry.count += qty;
      if (h.due) {
        const ts = Date.parse(h.due + "T12:00:00");
        if (!isNaN(ts)) entry.dates.push(ts);
      }
      byItem.set(h.summary, entry);
    }
    const top = Array.from(byItem.entries())
      .map(([summary, { count, dates }]) => {
        dates.sort((a, b) => a - b);
        let avg = null;
        if (count >= 2 && dates.length >= 2) {
          const spanDays = (dates[dates.length - 1] - dates[0]) / 86400000;
          if (spanDays > 0) avg = Math.max(1, Math.round(spanDays / (count - 1)));
        }
        return { summary, count, avg };
      })
      .sort((a, b) => b.count - a.count || a.summary.localeCompare(b.summary, t.locale))
      .slice(0, 8);

    const topTitle = document.createElement("div");
    topTitle.className = "sec-title";
    topTitle.textContent = t.topItemsTitle;
    panel.appendChild(topTitle);

    const topBox = document.createElement("div");
    topBox.style.display = "flex";
    topBox.style.flexDirection = "column";
    topBox.style.gap = "4px";
    for (const item of top) {
      const row = document.createElement("div");
      row.className = "stat-row";
      row.innerHTML = `
        <span>${this._esc(item.summary)}</span>
        <span class="stat-meta">${item.count}×${item.avg !== null ? ` · ~${item.avg}${t.dayShort}` : ""}</span>
      `;
      topBox.appendChild(row);
    }
    panel.appendChild(topBox);

    const histTitle = document.createElement("div");
    histTitle.className = "sec-title";
    histTitle.textContent = t.recentPurchasesTitle;
    panel.appendChild(histTitle);

    const list = document.createElement("div");
    list.className = "results";
    list.style.maxHeight = "220px";
    const sorted = [...filtered].sort(
      (a, b) => (b.due || "").localeCompare(a.due || "") || (a.summary || "").localeCompare(b.summary || "", t.locale)
    );
    let curDate = "";
    for (const h of sorted.slice(0, 30)) {
      const d = h.due || t.noDate;
      if (d !== curDate) {
        curDate = d;
        const dh = document.createElement("div");
        dh.className = "hist-date";
        dh.textContent = d;
        list.appendChild(dh);
      }
      const { qty, note } = this._parseHistoryDesc(h.description);
      const metaParts = [];
      if (qty > 1) metaParts.push(`×${qty}`);
      if (note) metaParts.push(`📝 ${this._esc(note)}`);
      const row = document.createElement("div");
      row.className = "stat-row";
      row.innerHTML = `
        <span>${this._esc(h.summary)}</span>
        ${metaParts.length ? `<span class="stat-meta">${metaParts.join(" · ")}</span>` : ""}
      `;
      list.appendChild(row);
    }
    panel.appendChild(list);
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }
}

if (!customElements.get("smart-shopping-card")) {
  customElements.define("smart-shopping-card", SmartShoppingCard);
}

// Backward-compatible alias for existing `custom:courses-search-card` configs
class CoursesSearchCardCompat extends SmartShoppingCard {}
if (!customElements.get("courses-search-card")) {
  customElements.define("courses-search-card", CoursesSearchCardCompat);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "smart-shopping-card")) {
  window.customCards.push({
    type: "smart-shopping-card",
    name: TRANSLATIONS.en.cardName,
    description: TRANSLATIONS.en.cardDescription,
    preview: true,
  });
}

console.info(
  `%c SMART-SHOPPING-CARD %c v${CARD_VERSION} `,
  "color: white; background: #2e7d32; font-weight: 700;",
  "color: #2e7d32; background: white; font-weight: 700;"
);
