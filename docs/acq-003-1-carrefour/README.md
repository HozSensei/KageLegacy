# ACQ-003.1 · Carrefour Roguelite

Le carrefour représente la bifurcation d’une mission de rang B. Les deux tracés partent d’un point commun et rejoignent la suite du parcours. Les intitulés et le libellé du multiplicateur reprennent ceux du jeu. Les nombres correspondent aux combats de l’ensemble du parcours, ouverture et finale comprises.

| Sentier | Combats | XP de fin |
| --- | ---: | ---: |
| Court | 4 | ×1 |
| Long | 5 | ×1,35 |

Les valeurs viennent de [missionPathConfig.js](../../backend/src/config/missionPathConfig.js) et de [missionRunEconomy.js](../../backend/src/config/missionRunEconomy.js). Les étapes classiques utilisent les numéros, titres et descriptions du composant Missions. Le carrefour se lit avec et sans JavaScript.

| Page | 1 440 px | 768 px | 390 px | 320 px |
| --- | --- | --- | --- | --- |
| Missions FR | [Capture](missions-fr-1440.webp) | [Capture](missions-fr-768.webp) | [Capture](missions-fr-390.webp) | [Capture](missions-fr-320.webp) |
| Missions EN | [Capture](missions-en-1440.webp) | [Capture](missions-en-768.webp) | [Capture](missions-en-390.webp) | [Capture](missions-en-320.webp) |

Vues rapprochées · [Timeline desktop](missions-fr-timeline.webp), [timeline mobile](missions-fr-timeline-mobile.webp), [carrefour desktop](missions-fr-carrefour.webp) et [carrefour mobile](missions-fr-carrefour-mobile.webp).

## Vérifications

- Lint frontend, build Vite, prérendu et contrôle HTTP et SEO des douze routes publiques.
- 91 tests frontend. Chromium en FR et EN aux quatre largeurs ci-dessus, avec et sans JavaScript. Contrôle des métadonnées de chaque sentier, de la visibilité de la timeline et de l’absence de débordement horizontal.
