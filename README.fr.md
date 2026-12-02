# 🛒 Liste de courses intelligente pour Home Assistant

[![Marketplace / HACS](https://img.shields.io/badge/HA%20Marketplace%20%2F%20HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)
[![Licence : MIT](https://img.shields.io/badge/Licence-MIT-green.svg)](LICENSE)

> 🇬🇧 **[Read the English documentation (README.md)](README.md)**

Transformez l'intégration native **Liste de tâches locale (`Local To-do`)** de Home Assistant en un véritable assistant de courses trié dans l'ordre des rayons de votre supermarché — **sans serveur externe, sans Grocy, sans base de données et sans cloud**.

<!-- Ajoutez vos captures d'écran avant publication ! -->
<!-- ![Aperçu de la vue Courses](docs/screenshot-dashboard-fr.png) -->

---

## ✨ Le principe

La plupart des solutions de courses sont soit trop basiques (ressaisir les mêmes articles chaque semaine dans le désordre), soit trop lourdes à maintenir (serveur tiers, add-on dédié…).

Cette approche repose sur une astuce simple **100 % native Home Assistant** :

1. **Une seule liste `todo.courses` joue le rôle de catalogue ET de liste active**
   - Tous vos produits habituels (~245 articles dans le catalogue FR fourni) sont enregistrés dans `todo.courses` avec un préfixe numéroté dans l'ordre exact de votre supermarché (`01-Divers : Piles 🔋` → `16-Surgelés : Glaçons 🧊`).
   - **`completed`** = produit en réserve dans le catalogue.
   - **`needs_action`** = article à acheter lors des prochaines courses.
   - La carte native `todo-list` réglée sur `display_order: alpha_asc` et `hide_completed: true` affiche donc automatiquement vos courses **dans l'ordre de votre parcours en magasin**.
2. **Une carte Lovelace autonome (`custom:smart-shopping-card`)**
   - **🔍 Recherche** : recherche instantanée insensible aux accents, filtre par rayon et par fréquence (`Hebdo` / `Mensuel`), ajout/retrait en 1 clic, édition de note produit (marque, quantité…), changement de fréquence en 1 clic (`Occas.` → `Hebdo` → `Mensuel`) et ajout rapide d'un nouvel article.
   - **🔁 À racheter** : suggère automatiquement les articles `Hebdo` (≥ 7 j) et `Mensuel` (≥ 30 j) à renouveler selon la date de votre dernier achat.
   - **📊 Suivi** : indicateurs sur 7 j / 30 j / Tout, top des articles les plus achetés avec intervalle moyen entre deux achats, historique chronologique et **export CSV en 1 clic**.
   - **🌍 Bilingue FR / EN automatique** selon la langue de Home Assistant.
3. **Deux Blueprints prêts à importer**
   - **Journalisation des achats** : dès qu'un article est coché en rayon dans `todo.courses`, il est archivé automatiquement dans `todo.historique_courses` avec la date du jour — avec cumul des quantités en cas d'achats multiples le même jour (`[qty:2]`, `[qty:3]`…) pour préserver la justesse des intervalles, ou mode déduplication simple au choix.
   - **Rappel géolocalisé au supermarché** : notifie *uniquement* la personne qui arrive dans une zone magasin s'il reste au moins 1 article à acheter, avec un **délai de refroidissement configurable** (cooldown, 60 min par défaut) contre les rebonds GPS et un bouton qui ouvre directement la vue Courses sur le téléphone.

---

## 📦 Installation pas à pas

### Étape 1 — Créer deux listes `Local To-do`

Dans Home Assistant : **Paramètres → Appareils et services → Ajouter une intégration → Liste de tâches locale (`Local To-do`)**, puis créez deux listes :
1. `Courses` → `todo.courses` (catalogue + courses en cours)
2. `Historique courses` → `todo.historique_courses` (journal des achats)

### Étape 2 — Installer la carte via le Marketplace Home Assistant (ou HACS)

**Home Assistant 2026.11+ (Marketplace natif) :**
1. Ouvrez **Paramètres → Marketplace → ⋮ (en haut à droite) → Dépôts personnalisés**.
2. Ajoutez `https://github.com/Herve81100/ha-smart-shopping-list` en catégorie **Tableau de bord (Dashboard)**.
3. Recherchez **Smart Shopping Card**, cliquez sur **Télécharger** puis rechargez votre navigateur *(le Marketplace lit `hacs.json` et déclare automatiquement la ressource sous `/local/community/...`)* .

**Home Assistant < 2026.11 (HACS) :**
- Mêmes étapes dans **HACS → Interface (Frontend) → ⋮ → Dépôts personnalisés**.

*(Alternative manuelle : copiez `smart-shopping-card.js` dans `/config/www/` puis déclarez `/local/smart-shopping-card.js` comme module JavaScript dans **Paramètres → Tableaux de bord → Ressources**.)*

### Étape 3 — Importer les deux Blueprints

1. **Journaliser les achats** — [`blueprints/automation/log_purchases.yaml`](blueprints/automation/log_purchases.yaml)

   [![Importer le Blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FHerve81100%2Fha-smart-shopping-list%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Flog_purchases.yaml)

2. **Rappel à l'arrivée au supermarché** — [`blueprints/automation/supermarket_reminder.yaml`](blueprints/automation/supermarket_reminder.yaml)

   [![Importer le Blueprint](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2FHerve81100%2Fha-smart-shopping-list%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fsupermarket_reminder.yaml)

   *Astuce pour les libellés en français dans ce blueprint* :
   - Préfixe du titre : `Liste de courses`
   - Bouton : `Ouvrir la liste`
   - Préfixe / singulier / pluriel / suffixe : `Il reste` / `article` / `articles` / `sur la liste de courses.`

### Étape 4 — Ajouter la vue au tableau de bord

Copiez-collez [`dashboards/shopping-view-fr.yaml`](dashboards/shopping-view-fr.yaml) dans une nouvelle vue de type **Sections** et adaptez vos entités si besoin.

### Étape 5 — Remplir le catalogue de départ (optionnel)

Vous pouvez enrichir votre catalogue au fil de l'eau, ou importer directement les **245 articles français classés en 16 rayons** depuis [`catalogs/catalog_fr.csv`](catalogs/catalog_fr.csv) (à adapter à l'ordre de votre magasin avant import) :

> [!IMPORTANT]
> Désactivez temporairement l'automatisation **Journaliser les achats** pendant l'import initial afin de ne pas enregistrer les 245 articles comme des achats du jour.

```bash
python3 catalogs/import_catalog.py \
  --url http://homeassistant.local:8123 \
  --token VOTRE_JETON_ACCES_LONGUE_DUREE \
  --entity todo.courses \
  --csv catalogs/catalog_fr.csv
```

*(Ajoutez `--dry-run` pour prévisualiser l'import sans rien écrire.)*

---

## ⚙️ Configuration de la carte

```yaml
type: custom:smart-shopping-card
entity: todo.courses
history_entity: todo.historique_courses
title: Courses — Recherche & Suivi
placeholder: Chercher un article (ex. lait, citron, pâtes…)
max_results: 40
weekly_days: 7
monthly_days: 30
```

*(Note : le type `custom:courses-search-card` reste également supporté en alias rétro-compatible.)*

---

## 📄 Licence

MIT — libre d'utilisation, d'adaptation et de partage.
