# Brouillon de post pour le forum HACF (forum.hacf.fr)

> **Catégorie suggérée** : *Partage* ou *Interface / Dashboards*
> **Titre suggéré** : `[Partage] Liste de courses intelligente 100 % Local To-do : tri par rayons, recherche, suggestions "À racheter", suivi et rappel géolocalisé`
> **Avant de publier** :
> 1. Pousse ce dépôt sur `https://github.com/Herve81100/ha-smart-shopping-list`.
> 2. Prends 3 captures d'écran sur ton téléphone/PC (onglet *Recherche*, onglet *À racheter* ou *Suivi*, et la liste *Courses en cours* triée par rayon — pense à flouter/masquer tes zones locales si besoin).

---

Bonjour la communauté ! 👋

Je partage aujourd'hui notre système de **liste de courses sur Home Assistant** qu'on utilise au quotidien à la maison. L'objectif était d'avoir quelque chose de vraiment fluide en magasin, **sans serveur externe (pas de Grocy, pas de cloud, pas d'appli tierce)**, uniquement basé sur l'intégration native **Local To-do**.

*(📸 Insérer ici 1 ou 2 captures d'écran de la vue Courses)*

### 💡 L'idée de départ

Plutôt que de ressaisir « lait », « œufs », « bananes » chaque semaine dans le désordre :

1. **Une seule liste `todo.courses` sert à la fois de catalogue (~245 produits) ET de liste de courses active** :
   - Chaque article porte un préfixe numéroté dans l'ordre exact de nos rayons (`01-Divers : Piles 🔋` … `05-Boissons : Coca 🥤` … `15-Fruits : Bananes 🍌` … `16-Surgelés : Glaces 🍨`).
   - Les articles **cochés (`completed`)** forment le catalogue en réserve.
   - Les articles **non cochés (`needs_action`)** sont les courses en cours.
   - La carte native `todo-list` configurée avec `display_order: alpha_asc` et `hide_completed: true` trie donc automatiquement notre liste **dans l'ordre exact de notre parcours en magasin** !

2. **Une carte Lovelace dédiée (`smart-shopping-card`, installable via HACS)** avec 3 onglets :
   - **🔍 Recherche** : recherche instantanée sans accents, filtre par rayon et par fréquence (`Hebdo` / `Mensuel`), ajout/retrait en 1 clic, note libre par article (ex. marque ou quantité), changement de fréquence en 1 clic et ajout rapide d'un nouvel article directement dans le bon rayon.
   - **🔁 À racheter** : croise les articles `Hebdo` (≥ 7 j) et `Mensuel` (≥ 30 j) avec la date de dernier achat pour suggérer automatiquement ce qui arrive probablement à court.
   - **📊 Suivi** : statistiques sur 7 j / 30 j / Tout, top des articles les plus achetés avec fréquence réelle moyenne, historique par date et **copie CSV en 1 clic** (pour Excel / Google Sheets).

3. **Deux Blueprints pour automatiser le reste** :
   - **Journalisation automatique** : dès qu'on coche un article en rayon, il est recopié dans une 2e liste `todo.historique_courses` avec la date du jour (sans doublon quotidien).
   - **Rappel à l'arrivée au supermarché** : envoie une notification *uniquement* à la personne qui entre dans une zone magasin, seulement s'il reste au moins 1 article, avec un bouton qui ouvre directement la vue Courses dans l'app Companion.

### 📦 Tout est prêt à installer (HACS + Blueprints + Catalogue FR)

J'ai regroupé la carte (bilingue FR/EN), les deux Blueprints, le YAML de la vue Sections, un catalogue de départ de **245 articles français en 16 rayons** et un petit script Python d'import dans ce dépôt GitHub :

👉 **https://github.com/Herve81100/ha-smart-shopping-list**
📖 Documentation en français : **https://github.com/Herve81100/ha-smart-shopping-list/blob/main/README.fr.md**

N'hésitez pas à tester, proposer des améliorations ou partager vos retours !
