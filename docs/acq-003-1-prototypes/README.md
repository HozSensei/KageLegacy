# ACQ-003.1 · Revue des prototypes intégrés

Captures Chromium du build prérendu servi par Nginx. Largeurs en pixels CSS, fenêtre de 900 px de haut et mouvement réduit pour stabiliser les captures. Les états de session ont été simulés localement.

| Page | 1 440 px | 768 px | 390 px | 320 px |
| --- | --- | --- | --- | --- |
| Multijoueur FR | [Vue](multijoueur-fr-1440.webp) | [Vue](multijoueur-fr-768.webp) | [Vue](multijoueur-fr-390.webp) | [Vue](multijoueur-fr-320.webp) |
| Missions FR | [Vue](missions-fr-1440.webp) | [Vue](missions-fr-768.webp) | [Vue](missions-fr-390.webp) | [Vue](missions-fr-320.webp) |
| Multiplayer EN | [View](multijoueur-en-1440.webp) | [View](multijoueur-en-768.webp) | [View](multijoueur-en-390.webp) | [View](multijoueur-en-320.webp) |
| Missions EN | [View](missions-en-1440.webp) | [View](missions-en-768.webp) | [View](missions-en-390.webp) | [View](missions-en-320.webp) |

| Vue rapprochée | Multijoueur | Missions |
| --- | --- | --- |
| Combat | [Coopération](multijoueur-fr-combat.webp) | [Ouverture](missions-fr-combat.webp) · [Boss](missions-fr-boss.webp) |
| Cartes | [Main coopérative](multijoueur-fr-cartes.webp) | [Main de mission](missions-fr-cartes.webp) |
| Sélection de mission | [Rang D](multijoueur-fr-mission.webp) | [Rang B](missions-fr-mission.webp) · [Carrefour](missions-fr-carrefour.webp) |

## Composants Vue

| Composant | Réutilisation |
| --- | --- |
| [CombatFighter.vue](../../frontend/src/components/combat/CombatFighter.vue) | Combattants des démonstrations coopérative, solo et PvP. |
| [NinjaProfileCard.vue](../../frontend/src/components/player/NinjaProfileCard.vue) | Fiches, jauges de vie, armure, chakra et états via CombatFighter. |
| [NinjaPortrait.vue](../../frontend/src/components/player/NinjaPortrait.vue) | Cadre et traitement des avatars avec des fichiers WebP dérivés de la planche originale. La source d’image optimisée est optionnelle. |
| [IntentDisplay.vue](../../frontend/src/components/combat/IntentDisplay.vue) | Actions ennemies et cible coopérative. |
| [CardDisplay.vue](../../frontend/src/components/cards/CardDisplay.vue) | Cartes originales et effets localisés dans les éventails de combat et de récompenses. |
| [ItemBlock.vue](../../frontend/src/components/inventory/ItemBlock.vue) | Objets de la poche et du colporteur. Le téléport du filactère est rendu uniquement lorsqu’un déclencheur existe, ce qui permet l’hydratation des blocs statiques. |
| [AppIcon.vue](../../frontend/src/components/ui/AppIcon.vue) | Pictogrammes du parcours et des villages. |
| [LandingView.vue](../../frontend/src/views/LandingView.vue) | En-tête, navigation, langue, pied de page et intégration des CTA. |

### Présentation isolée

- [MissionSelectionCard.vue](../../frontend/src/components/missions/MissionSelectionCard.vue) reprend le markup et les styles de la sélection de mission, y compris la lettre de rang. [MissionsCombatView.vue](../../frontend/src/views/MissionsCombatView.vue) fournit toujours les récompenses, le verrouillage, la difficulté et l’action de lancement.
- [LandingActions.vue](../../frontend/src/components/landing/LandingActions.vue) réemploie la logique d’affichage des CTA du hero dans le bandeau panoramique.
- [PreviewFan.vue](../../frontend/src/views/landing/PreviewFan.vue) positionne les cartes en éventail. Le composant [CombatHand.vue](../../frontend/src/components/combat/CombatHand.vue) gère la sélection et le glisser-déposer d’un vrai tour. Les cartes statiques de la landing peuvent se soulever au survol.
- La timeline et le tracé du carrefour constituent la composition éditoriale. Le composant [MissionPathTree.vue](../../frontend/src/components/missions/MissionPathTree.vue) représente une partie active avec des états et des actions. La landing illustre les étapes et leurs conséquences à partir de données locales.

### Assets

- [coop-duo.webp](../../frontend/src/assets/landing/coop-duo.webp) provient de l’illustration originale du prototype multijoueur. Elle passe de 173 306 à 134 396 octets à 1 536 × 1 024.
- [coop-aspirant-1.webp](../../frontend/src/assets/landing/coop-aspirant-1.webp), [coop-aspirant-2.webp](../../frontend/src/assets/landing/coop-aspirant-2.webp) et [coop-aspirant-3.webp](../../frontend/src/assets/landing/coop-aspirant-3.webp) reprennent les trois premiers portraits d’[Aspirant.png](../../frontend/src/assets/avatars/Aspirant.png), avec le cadrage du composant de jeu. Les trois WebP pèsent 29 822 octets au total.
- Illustrations réutilisées dans [assets/illustrations](../../frontend/src/assets/illustrations) · `forest-path.webp` et `village-gate.webp`. L’illustration du bandeau se charge lorsque le lecteur approche de la section. Les fonds de combat [bg-ennemi-preview.webp](../../frontend/src/assets/landing/bg-ennemi-preview.webp) et [bg-boss-preview.webp](../../frontend/src/assets/landing/bg-boss-preview.webp) dérivent des deux illustrations d’origine et totalisent 127 020 octets.
- Illustrations réutilisées dans [assets/cards](../../frontend/src/assets/cards) · `garde-croisee.webp`, `lance-de-foudre.webp`, `frappe-opportuniste.webp`, `illusion-tranchante.webp` et `elixir-clair.webp`. Typographies du projet · Bricolage Grotesque et Inter.
- Les captures de jeu précédemment intégrées ont été retirées du code source de ces pages. Les captures de ce dossier servent à la revue.

### Écarts de composition et données

- Sur écran étroit, l’adversaire passe sous les deux ninjas en coopération. Cet agencement laisse de la place aux jauges et à l’intention du composant natif. Sur mobile, la timeline des missions est à gauche et les étapes à droite.
- Les écussons de démonstration deviennent le pictogramme Village et les couleurs officielles des trois factions. Le catalogue du dépôt fournit les noms et couleurs. Le paysage panoramique réutilise la porte du village.
- Les missions D et C se terminent sur un combat ordinaire. Le parcours illustré est une mission B. Les deux branches de l’exemple B prévoient quatre ou cinq combats au total, boss compris. Les chiffres, les adversaires et l’inventaire se fondent sur [missionPathConfig.js](../../backend/src/config/missionPathConfig.js), [enemyTemplates.js](../../backend/src/services/deckCombat/enemyTemplates.js), [itemCatalog.js](../../backend/src/config/itemCatalog.js) et [themeCards.js](../../frontend/src/content/themeCards.js). Les PV courants correspondent à des instantanés fictifs.
- Les CTA conservent la vérification de session et la navigation de Kagekuni. Les démonstrations de combat et de mission sont intégralement prérendues et leurs données ne déclenchent aucun appel API. Avec JavaScript, la vérification de session publique existante sert aux CTA.

## Vérifications

| Contrôle | Résultat local |
| --- | --- |
| Lint et build | ESLint frontend et backend, build Vite et prérendu réussis. |
| Suites de tests | 91 tests frontend, 164 tests du moteur de combat et 80 tests de missions réussis. |
| SEO | Le script `frontend/scripts/check-public-http.mjs` passe sur la configuration Nginx du dépôt. Titres, descriptions, canoniques, hreflang et balises Open Graph sont identiques au commit précédent sur les douze routes publiques. Sitemap et robots.txt identiques. |
| Responsive et prérendu | 32 configurations Chromium · quatre routes FR/EN, quatre largeurs et deux états JavaScript. Contenu et composants de démonstration visibles, aucun défilement horizontal, aucune erreur d’hydratation. |
| Mouvement | Le tracé progressif est actif en mode standard et désactivé avec `prefers-reduced-motion`. |
| CTA | Affichage anonyme, invité et connecté vérifié dans le hero et le bandeau des quatre routes. La requête d’essai contient la langue de la page. Réponses de session et d’essai simulées. |
| Sélection en jeu | À partir d’une API simulée, comparaison de la typographie du rang, des récompenses, du verrouillage et de la requête de lancement en mode difficile. Résultats identiques avant et après. |
| Périmètre visuel | Accueil, RPG et Cartes FR/EN identiques pixel par pixel à 1 440 px face au commit précédent. |

À cache froid, en français et à 1 440 × 900 avant défilement, les corps de réponses des ressources encodées passent de 538 à 797 kB pour Missions et de 520 à 735 kB pour Multijoueur. Le JavaScript représente environ 233 kB sur chaque page, contre 217 kB auparavant. La hausse vient principalement des illustrations du hero et des composants de combat rendus dans la page. Le bandeau final charge son image à l’approche de sa zone. Ces mesures locales excluent le document HTML initial et dépendent du seuil de chargement différé de Chromium.
