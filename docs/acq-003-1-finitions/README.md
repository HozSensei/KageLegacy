# ACQ-003.1 · Finitions des pages Multijoueur et Missions

Captures du build prérendu dans Chromium. Les largeurs sont exprimées en pixels CSS. Le mouvement réduit est activé pour stabiliser les images.

| Page | 1 440 px | 768 px | 390 px | 320 px |
| --- | --- | --- | --- | --- |
| Multijoueur FR | [Capture](multijoueur-fr-1440.webp) | [Capture](multijoueur-fr-768.webp) | [Capture](multijoueur-fr-390.webp) | [Capture](multijoueur-fr-320.webp) |
| Missions FR | [Capture](missions-fr-1440.webp) | [Capture](missions-fr-768.webp) | [Capture](missions-fr-390.webp) | [Capture](missions-fr-320.webp) |
| Multiplayer EN | [Capture](multijoueur-en-1440.webp) | [Capture](multijoueur-en-768.webp) | [Capture](multijoueur-en-390.webp) | [Capture](multijoueur-en-320.webp) |
| Missions EN | [Capture](missions-en-1440.webp) | [Capture](missions-en-768.webp) | [Capture](missions-en-390.webp) | [Capture](missions-en-320.webp) |

Vues rapprochées des heroes à 1 440 px · [Multijoueur](multijoueur-fr-hero.webp) et [Missions](missions-fr-hero.webp).

## Finitions

- **Heroes.** Les profils natifs et les mains de cinq cartes reposent directement sur le décor. Les éventails occupent deux rangées sur les petits écrans. Les profils de niveau 5 suivent les allocations Taijutsu, Ninjutsu et Genjutsu de [realMissionBalanceProfiles.js](../../backend/src/config/realMissionBalanceProfiles.js), avec les quatre arts et les bonus de PV correspondants. La taille de la main suit [DRAW_PER_TURN](../../backend/src/services/deckCombat/constants.js).
- **Multijoueur.** Le cadrage dégage les deux visages. Les CTA du hero s’alignent sur les grands écrans. Les étapes de préparation sont numérotées, l’éventail recouvre légèrement le bas des fiches de la section des decks et le duel reprend le losange VS de l’arène. La section Prestige agrandit le pictogramme Village et met en valeur les couleurs des trois factions.
- **Missions.** La forêt est moins saturée et le tracé doré ressort sur un fond uni. La timeline conserve l’alternance et le carrefour. Le boss de rang B clôt le parcours dans une scène panoramique avec sa fiche native et son intention. Les cartes de récompense occupent davantage d’espace.
- Les deux bandeaux finaux conservent leur composition. Les visuels utilisent les mêmes assets que dans la [revue des prototypes intégrés](../acq-003-1-prototypes/README.md).

## Vérifications locales

- Lint frontend, build Vite et prérendu statique réussis. 91 tests frontend, 164 tests du moteur de combat et 80 tests de missions réussis.
- Contrôle HTTP avec Nginx sur les 12 routes publiques. Métadonnées, sitemap et robots.txt identiques. Accueil, RPG et Cartes FR/EN identiques pixel par pixel à 1 440 px.
- Chromium sur les quatre routes FR/EN, à 1 440, 768, 390 et 320 px, avec et sans JavaScript. Contrôles des cinq cartes, des quatre arts, des intentions, de la visibilité du contenu et du débordement horizontal. Pas d’erreur d’hydratation.
- Survol des cartes et animation du tracé vérifiés en mode standard et avec `prefers-reduced-motion`. Contrôle de l’alignement des CTA et de l’espace entre le losange VS et les profils.
- États des CTA simulés dans le hero et le bandeau. Contrôle en jeu de la sélection de mission en mode difficile, du verrouillage, des récompenses et du contenu de la requête de lancement avec API simulée. Rendu du VS en arène comparé à la version précédente aux quatre largeurs.
- À cache froid, en français à 1 440 × 900, les ressources chargées avant défilement passent d’environ 735 à 771 kB sur Multijoueur et de 797 à 848 kB sur Missions. Les cinq cartes rapprochent le chargement de leurs illustrations du début de la visite. La passe n’ajoute ni asset source ni dépendance.
