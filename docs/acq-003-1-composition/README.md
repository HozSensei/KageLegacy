# ACQ-003.1 · Ajustements de composition

Captures du build prérendu dans Chromium, avec mouvement réduit. Les largeurs sont en pixels CSS.

| Page | 1 440 px | 768 px | 390 px | 320 px |
| --- | --- | --- | --- | --- |
| Multijoueur FR | [Capture](multijoueur-fr-1440.webp) | [Capture](multijoueur-fr-768.webp) | [Capture](multijoueur-fr-390.webp) | [Capture](multijoueur-fr-320.webp) |
| Missions FR | [Capture](missions-fr-1440.webp) | [Capture](missions-fr-768.webp) | [Capture](missions-fr-390.webp) | [Capture](missions-fr-320.webp) |
| Multiplayer EN | [Capture](multijoueur-en-1440.webp) | [Capture](multijoueur-en-768.webp) | [Capture](multijoueur-en-390.webp) | [Capture](multijoueur-en-320.webp) |
| Missions EN | [Capture](missions-en-1440.webp) | [Capture](missions-en-768.webp) | [Capture](missions-en-390.webp) | [Capture](missions-en-320.webp) |

Vues rapprochées · [Hero Multijoueur](multijoueur-fr-hero.webp), [hero Missions](missions-fr-hero.webp), [carrefour desktop](missions-fr-carrefour.webp) et [carrefour mobile](missions-fr-carrefour-mobile.webp).

## Composition

- Les démonstrations des deux heroes se limitent aux fiches de combat natives. Le hero Multijoueur élargit sa zone de combat et place les fiches sous les deux visages. Les cinq cartes originales sont réunies dans la section « Deux ninjas, deux decks ».
- Le combat d’ouverture de la timeline Missions présente la fiche ennemie et son intention. Les deux tracés dorés du carrefour divergent et se rejoignent. Le boss occupe la droite de la finale sur desktop. Son illustration est celle de sa fiche native.
- Sur mobile, les deux branches du carrefour restent côte à côte et rejoignent le rail à gauche. L’adversaire coopératif occupe sa propre rangée. L’éventail Multijoueur présente les cinq cartes sur deux rangées aux largeurs les plus étroites.
- Les bandeaux finaux, la préparation coopérative, le PvP, le prestige et l’éventail de récompenses restent en place. Cette passe réutilise les composants et assets déjà présents dans le dépôt.

## Vérifications locales

- Lint frontend, build Vite et prérendu statique réussis. 91 tests frontend, 164 tests de combat et 80 tests de missions réussis.
- Contrôle HTTP sur Nginx des 12 routes publiques, de leurs métadonnées, du sitemap et de robots.txt. Les états des CTA ont été vérifiés avec des réponses de session simulées. Les vues Accueil, Cartes et RPG conservent le même texte et les mêmes dimensions à 1 440 px en FR et EN.
- 32 configurations Chromium, avec et sans JavaScript, aux quatre largeurs et dans les deux langues. Les fiches et indications de combat restent visibles, sans débordement horizontal ni erreur d’hydratation. Le mouvement réduit et la progression du tracé ont été contrôlés.
- À cache froid en FR à 1 440 × 900, le transfert initial des ressources mesurées hors document HTML reste à environ 771 kB sur Multijoueur et passe d’environ 848 à 756 kB sur Missions par rapport à la passe précédente.
