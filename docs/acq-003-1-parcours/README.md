# ACQ-003.1 · Parcours Missions et hero Multijoueur

Le parcours public réutilise [MissionPathNode.vue](../../frontend/src/components/missions/MissionPathNode.vue), le composant de l’écran Missions. Les cinq étapes numérotées partagent un rail vertical à gauche. Le carrefour présente les deux routes sous forme de texte lisible avec ou sans JavaScript. Les fiches de combat, les intentions et les objets restent visibles aux étapes correspondantes.

Le hero Multijoueur utilise une illustration de fond sur toute la largeur. Le texte à gauche occupe la moitié du conteneur à 1 440 px, dans la partie assombrie par le dégradé. La rangée de profils remplit le même conteneur sous le texte. Les trois fiches ont la même hauteur. Le losange VS sépare les deux ninjas de l’adversaire, qui passe en dessous sur mobile.

| Page | 1 440 px | 768 px | 390 px | 320 px |
| --- | --- | --- | --- | --- |
| Multijoueur FR | [Capture](multijoueur-fr-1440.webp) | [Capture](multijoueur-fr-768.webp) | [Capture](multijoueur-fr-390.webp) | [Capture](multijoueur-fr-320.webp) |
| Missions FR | [Capture](missions-fr-1440.webp) | [Capture](missions-fr-768.webp) | [Capture](missions-fr-390.webp) | [Capture](missions-fr-320.webp) |
| Multiplayer EN | [Capture](multijoueur-en-1440.webp) | [Capture](multijoueur-en-768.webp) | [Capture](multijoueur-en-390.webp) | [Capture](multijoueur-en-320.webp) |
| Missions EN | [Capture](missions-en-1440.webp) | [Capture](missions-en-768.webp) | [Capture](missions-en-390.webp) | [Capture](missions-en-320.webp) |

Vues rapprochées · [Hero Multijoueur](multijoueur-fr-hero.webp), [hero Missions](missions-fr-hero.webp), [timeline desktop](missions-fr-timeline.webp) et [timeline mobile](missions-fr-timeline-mobile.webp).

## Vérifications

- Lint frontend, build Vite, prérendu statique, contrôle HTTP et SEO des douze routes et 91 tests frontend réussis.
- Chromium aux quatre largeurs, en FR et EN, avec et sans JavaScript. Vérification des cinq étapes, des deux routes au carrefour, de l’intention du boss et de l’absence de débordement horizontal. Le contrôle du hero vérifie l’alignement à gauche, le placement des profils sous le texte et le ratio de largeur à 1 440 px.
