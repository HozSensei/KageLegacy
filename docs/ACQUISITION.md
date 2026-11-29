# Kagekuni — Acquisition et SEO

## Fonctionnement commun
Ce document est la source de référence pour les décisions produit et marketing discutées avec ChatGPT et leur transmission à Codex. Lire AGENTS.md avant toute intervention. Codex doit consulter ce document depuis la branche à jour, traiter uniquement les demandes marquées VALIDÉ, respecter les dépendances et signaler les blocages. Après réalisation, documenter les fichiers modifiés, tests, résultats et limites dans le suivi ci-dessous. Ne pas considérer les propositions comme des autorisations d'implémentation. Pas de déploiement ni de fusion sans accord du propriétaire.

## Contexte et objectifs
Kagekuni (anciennement KageLegacy), https://kagekuni.com/, est un TCG ninja indépendant par navigateur, bilingue FR/EN, combinant collection, decks, missions à embranchements, progression RPG, coopération et duels asynchrones. Voir README.md et GAME_RULES.md pour les règles actuelles ; vérifier le code plutôt que supposer que toute la documentation est à jour.
La monétisation est temporairement indisponible ; conserver la possibilité d'un wipe. Priorité : attirer de vrais joueurs et mesurer leur activation et leur fidélisation, sans ajouter inutilement de mécaniques.

## Stratégie
- Positionnement à tester : ninja card RPG, tactical deck-building, roguelite missions, asynchronous multiplayer.
- Audiences : TCG, roguelites, RPG ninja, joueurs de navigateur.
- Reddit non prioritaire (barrières de participation). Annuaires secondaires, audience non vérifiée. Micro-créateurs, vidéos courtes de gameplay et SEO à explorer ; publicité expérimentale seulement après décision sur le budget.
- Exploiter les comptes invités et la coopération existants ; vérifier le parcours réel.
- Ne pas promettre de contenu ou fonctionnalités non disponibles en production.

## Demandes et roadmap

### ACQ-001 — Audit SEO et conversion
Statut : TERMINÉ — audit approuvé, PR #314 fusionnée.
Analyser les pages publiques, landing actuelle, router Vue, i18n, URLs, HTML indexable, Vite, Docker, Nginx, title/description, canonical, hreflang, Open Graph, robots.txt, sitemap, données structurées, performances et accessibilité mobile, parcours invité/inscription, instrumentation existante. Comparer prérendu statique et SSR en privilégiant une solution légère compatible avec l'architecture existante.
Livrable : état réel, lacunes, plan priorisé, fichiers concernés, risques, tests et critères d'acceptation. Distinguer ce qui est vérifié dans le code de ce qui nécessite une vérification en production. Ne pas modifier le code avant accord.

### ACQ-002 — Socle SEO
Statut : TERMINÉ — PR #315 fusionnée ; déploiement signalé par le propriétaire. Correction de navigation suivie dans ACQ-002.1.

Appliquer le plan de [ACQ-001-AUDIT.md](ACQ-001-AUDIT.md), avec les décisions suivantes qui priment sur ses propositions d'URL.

**P0 — Rendu et URL**
- Prérendu statique au build Vite des accueils et règles FR/EN, sans migration Nuxt ni SSR à la requête. HTML complet sans JS ni dépendance à la session ou à l'API ; source commune pour contenu et métadonnées.
- URL canoniques symétriques : /fr/, /en/, /fr/regles, /en/rules. Langue déterminée par l'URL publique, attribut html lang correct, sélecteur de langue avec liens équivalents. Préserver les ancres des règles.
- Racine / : point d'entrée international stable ; choisir et documenter une politique simple de redirection et x-default cohérente (par défaut français, sans redirection forcée des URL localisées). /rules redirige en 301 vers /fr/regles. Préserver les paramètres utiles et éviter les boucles. Ne pas modifier le comportement authentifié de /home ni les routes privées.
- Titres et descriptions uniques FR/EN, canonical absolu auto-référent, hreflang réciproques, Open Graph et images de partage existantes adaptées. Évaluer JSON-LD VideoGame conforme au contenu visible, sans inventer de faits.
- Sitemap XML des seules URL canoniques indexables et vrai robots.txt avec lien sitemap. Accueil et règles indexables ; login, register, legal, pages privées et administration noindex, sans bloquer l'exploration nécessaire à la lecture de la directive. Ne pas confondre noindex et contrôle d'accès.
- Nginx : vrais 404 pour chemins inconnus et assets absents ; conserver les routes SPA légitimes au rechargement et les comportements API/WebSocket existants.

**P1 — Performance et parcours**
- Lazy loading des vues privées, réduire le coût JS public et découpler le premier affichage public de la requête de session sans casser les redirections. Préserver le design et les CTA actuels. Vérifier accessibilité mobile dès 320 px, clavier, focus du menu et mouvement réduit.
- Tester le parcours invité, inscription, session, expiration et conversion en environnement isolé, FR/EN ; aucun compte de test en production. Pas d'instrumentation analytics à ce stade (ACQ-005 séparée).

**Validation**
- Build et tests existants, tests HTTP sur l'image/configuration de production locale : HTML sans JS, statut, langue, métadonnées, liens/ancres, redirections, sitemap/robots, 404, routes privées et API. Vérifier les images de partage et la cohérence du rendu après bootstrap.
- Comparer poids JS et mesures synthétiques à protocole identique ; ne pas présenter ces mesures comme des données terrain. Documenter les tests réellement exécutés, les limites et les vérifications post-déploiement (Search Console, indexation, partage).
- Branche dédiée et PR ; mettre à jour le suivi. Aucun déploiement ni fusion sans accord. ACQ-003 à ACQ-005 hors périmètre.

### ACQ-002.1 — Navigation publique des joueurs authentifiés
Statut : TERMINÉ — PR #316 fusionnée ; contrôles SEO production rapportés conformes.

Après déploiement de la PR #315, le propriétaire constate qu'un joueur connecté visitant /fr/ voit la landing puis est redirigé vers /home après environ une seconde. Supprimer cette redirection automatique plutôt que l'accélérer.

- Les accueils FR/EN, les règles et les futures landing pages restent accessibles indépendamment de la session, y compris après rechargement et navigation directe. La racine conserve sa politique de localisation.
- Adapter le header et les CTA : pour une session authentifiée, proposer « Reprendre ma partie » / « Resume playing » vers /home (le garde privé gère ensuite la création de personnage si nécessaire) plutôt que les actions invité/inscription. Ne pas créer un nouveau compte invité pour une session existante.
- Pendant la résolution initiale de session, éviter le flash des CTA d'inscription/invité ; réserver leur espace ou utiliser un état neutre accessible, sans bloquer l'affichage du contenu public ni dégrader le HTML prérendu. Les visiteurs anonymes retrouvent les CTA habituels dès résolution ; gérer aussi les erreurs réseau sans état d'attente permanent.
- Conserver les protections des routes privées, les redirections de /login et /register pour les sessions authentifiées, les règles de création de personnage et les comportements de conversion/expiration des invités.
- Préserver le design, FR/EN, les liens, métadonnées, prérendu et indexabilité. Ne pas introduire de dépendance à la session pour le rendu statique.
- Tests : accès direct et navigation client aux pages publiques FR/EN avec session anonyme, authentifiée et invitée ; session lente, expirée ou indisponible ; absence de redirection et de flash des CTA ; reprise vers le hub ou création de personnage ; protections privées, login/register, build et contrôles HTTP SEO existants.
- Branche dédiée, PR, compte rendu des tests et limites. Aucun déploiement ni fusion sans accord. ACQ-003 à ACQ-005 hors périmètre.

### ACQ-003 — Landing pages thématiques
Statut : TERMINÉ — PR #317 fusionnée, validation visuelle finale acquise après ACQ-003.1.

| FR | EN | Angle éditorial |
| --- | --- | --- |
| /fr/jeu-de-cartes-ninja | /en/ninja-card-game | Collection, boosters, raretés, techniques, synergies et decks |
| /fr/rpg-ninja | /en/ninja-rpg | Personnage, villages, affinités, talents et progression Aspirant à Kage |
| /fr/jeu-de-cartes-roguelite | /en/roguelite-card-game | Missions à embranchements, rencontres, combats, risques et boss |
| /fr/jeu-de-cartes-multijoueur | /en/multiplayer-card-game | Coopération, PvP asynchrone, rivalités et classements |

- Vérifier les fonctionnalités et chiffres dans le code et les règles actuelles avant rédaction. Ne pas promettre de fonctionnalités futures ni présenter le PvP asynchrone comme temps réel. Pas de références à des franchises tierces dans le contenu marketing.
- Chaque page : H1 et hero propres, proposition de valeur, sections illustrées expliquant concrètement les mécaniques pertinentes, CTA et liens vers les autres pages utiles. Contenu original et naturel dans chaque langue, non dupliqué de l'accueil. Les expressions des URL sont des hypothèses de mots-clés, pas des volumes vérifiés ; éviter le bourrage de mots-clés.
- Réutiliser header, footer, composants, illustrations et cartes réellement disponibles ; préserver identité visuelle, responsive et accessibilité. Composants communs mais compositions adaptées aux thèmes. Aucun asset externe générique nécessaire.
- CTA adaptés à la session selon ACQ-002.1 : accès public sans redirection, reprise vers /home pour connecté, parcours invité/inscription pour anonyme, état neutre pendant vérification. Préserver le prérendu indépendant de la session.
- Intégrer au registre SEO et au prérendu existants : HTML complet sans JS, lang, title, description, canonical, hreflang réciproques, x-default cohérent, Open Graph, sitemap (12 URL indexables au total si les quatre existantes restent inchangées). Liens FR/EN équivalents et navigation depuis accueil/footer, sans pages orphelines.
- Tests : build, suites existantes, contrôles HTTP SEO étendus aux huit URL, navigation directe et client, liens et images, 404, mobile 320 px et desktop, CTA anonyme/connecté/invité et absence de régression des quatre pages existantes. Documenter résultats et limites, joindre captures si possible.
- Branche dédiée et PR ; aucune fusion ni déploiement sans accord. ACQ-004 et ACQ-005 hors périmètre.

### ACQ-003.1 — Refonte visuelle et éditoriale des landing pages
Statut : TERMINÉ — validation visuelle finale par le propriétaire et PR #318 fusionnée (fbbd6ea94ea440281c52d1d953b73b254080ae45). Les directives historiques ci-dessous ne constituent plus des demandes ouvertes.

Le propriétaire a constaté sur les pages déployées un hero trop haut avec vide après le CTA, une rupture de couleur de fond, un début de section masqué, des compositions répétitives image/texte, des paysages réutilisés sans rapport avec les mécaniques et des textes trop courts. ACQ-003 est techniquement réalisée mais sa qualité visuelle n'est pas acceptée. Ne pas se limiter à ajuster les marges ou remplacer les images.

**Direction commune**
- Conserver identité Kagekuni, header/footer, palette, typographies et CTA existants ; préserver l'accueil principal et les règles hors correction de régression. Mutualiser les primitives, pas une composition unique. Créer quatre compositions réellement distinctes, chacune bilingue.
- Hero dimensionné par son contenu, sans emplacement vide hérité du carrousel ; transition continue vers le fond suivant, aucun chevauchement involontaire, titres entièrement visibles. Vérifier aussi les hauteurs intermédiaires et le défilement.
- Exploiter les véritables assets et composants du jeu : cartes complètes avec effets lisibles, portraits, emblèmes, insignes, icônes, interfaces et fiche personnage. Réserver les paysages à l'immersion ; éviter les répétitions gratuites et le bureau administratif pour illustrer les mécaniques. Préférer des compositions graphiques riches (superpositions, typographie expressive, stepper, timeline, slider, carte topographique) aux trois rangées image/texte identiques. Ne pas ajouter des sections uniquement pour remplir.
- Textes FR/EN plus immersifs, concrets, orientés bénéfices joueur ; conserver un H1 explicite et des mots-clés naturels. Pas de chiffres, rangs, fonctionnalités ou promesses inventés.

**Compositions attendues**
- Cartes : éventail de véritables cartes superposées, familles et raretés réellement disponibles, carrousel ou sélection de techniques, démonstration d'un combo réel avec état puis exploitation, collection et amélioration. Ne pas afficher des cartes dont la description est vide si elles sont censées démontrer une mécanique.
- RPG : mettre en valeur la fiche personnage personnalisable existante (capture fournie par le propriétaire : portrait, nom, rang, niveau, village, titre, fond personnalisé, affinité, statistiques taijutsu/ninjutsu/genjutsu/médecine, PV, armure et chakra). Réutiliser le véritable composant ou extraire une présentation pure compatible avec le prérendu, alimentée par un personnage fictif cohérent et explicitement présenté comme exemple ; aucune donnée de compte réel, requête privée ou dépendance à la session. La fiche peut devenir le visuel principal du hero, avec une composition superposée et éventuellement une sélection de profils prédéfinis. Montrer ensuite une progression ascendante avec les vrais rangs/insignes et portraits, puis un aperçu pertinent des talents et du choix du village. Ne pas modifier le fonctionnement de la fiche privée.
- Roguelite : carte de mission à embranchements inspirée du vrai jeu, tracés topographiques, nœuds et choix, ressources, rencontres et boss. Démonstration légère facultative, clairement illustrative et fidèle aux règles ; pas de nouveau moteur de jeu.
- Multijoueur : composition de confrontation (diagonale, emblèmes et portraits, decks opposés, VS), coopération illustrée par un groupe de ninjas ou un aperçu de salon, prestige des villages avec exemple de classement explicitement fictif si utilisé. Distinguer coopération et duel asynchrone.

**Contraintes et acceptation**
- Interactions légères et accessibles : clavier, focus, contrôle des sliders, mouvement réduit, pas de lecture automatique incontrôlable. Contenu essentiel et liens présents dans le HTML sans JS ; aucune dépendance à un service externe. Préserver performances, optimiser images et chargement, éviter d'importer les stores/API privés dans le bundle public.
- Préserver les 12 URL, canonical/hreflang/x-default, sitemap, robots, Open Graph, statuts HTTP et CTA de session ACQ-002.1. Tester build, lint, suites pertinentes et contrôles HTTP SEO existants.
- Vérifier visuellement les quatre thèmes FR/EN à 320, 390, 768 et 1440 px, sans débordement ni titre masqué, avec et sans JS ; tester navigation et CTA. Fournir des captures pleine page des quatre thèmes sur mobile et desktop (au minimum FR, vérifier EN également), accessibles au propriétaire pour revue. Comparer poids public avant/après et documenter limites. Ne pas déclarer la validation visuelle acquise sans revue du propriétaire.
- Branche dédiée depuis main si PR #317 fusionnée, sinon poursuivre sa branche/PR en intégrant la présente demande. Aucun déploiement ni fusion sans accord. ACQ-004/005 hors périmètre.

### ACQ-003.1 — Complément de revue visuelle
Statut : TERMINÉ — complément historique, inclus dans la validation finale de la PR #318.

- Missions : remplacer le diagramme horizontal par un parcours vertical immersif, ligne centrale progressive au scroll, étapes alternées gauche/droite sur desktop, ligne à gauche et contenu à droite sur mobile. Représenter le combat initial, le colporteur, le carrefour avec véritable bifurcation courte/longue, les rencontres et le boss selon les règles existantes. Intégrer les explications de ressources et risques aux étapes plutôt que les répéter ailleurs. Exploiter les vrais visuels, cartes, objets et aperçus de combat, fond topographique discret. Animation légère au scroll (fondu/déplacement, progression de ligne), contenu intégral visible sans JS et en mouvement réduit ; aucun scroll forcé.
- Multijoueur : priorité au PvE coopératif (environ 70 % de la page), dès le H1, hero et accroches FR/EN. Montrer la préparation à deux, les decks et le déroulement réel des missions coopératives. Utiliser les véritables interfaces/visuels de combat coopératif et PvP, via captures optimisées ou composants de présentation fidèles avec données fictives ; remplacer le faux visuel VS et éviter les interfaces inventées. PvP asynchrone et prestige en sections secondaires. Ne pas promettre de mécaniques non disponibles.
- RPG : supprimer le pseudo-élément incliné .rpg-profile::before derrière la fiche personnage ; conserver la fiche réelle et la progression en escalier. Enrichir les trois villages avec leurs illustrations propres si disponibles. Sélection de profils fictifs facultative, sans complexité excessive.
- Cartes : conserver le hero en éventail et le reste de la page ; rendre le combo Lance de foudre → Frappe opportuniste plus explicite visuellement (liaison/flèche, état Vulnérable, exploitation, animation légère facultative), sans inventer d'effets.
- Préserver les acquis SEO, CTA, responsive, accessibilité, performances et contenu bilingue. Refaire les captures pleine page desktop/mobile des quatre thèmes, vérifier FR/EN et les résolutions déjà exigées, relancer les contrôles pertinents et documenter les résultats. Pas de refonte générale ni ACQ-004/005. Si PR #318 ouverte, poursuivre sa branche et intégrer ce complément depuis main en conservant son suivi ; sinon nouvelle branche depuis main. Aucune fusion ni déploiement sans accord.

### ACQ-004 — Catalogue public
Statut : DIFFÉRÉ — après ACQ-005.
La collection actuelle (CollectionView, CollectionGrid, CollectionDetailPanel, CardDisplay, catalogue /api/cards) offre déjà les briques nécessaires. La route /collection reste privée et nécessite un personnage. À terme, évaluer un catalogue public FR/EN en lecture seule et éventuellement des fiches de cartes indexables, en réutilisant les composants et définitions existants, sans exposer les possessions, decks ou ressources ni dupliquer la collection. Aucun développement ACQ-004 à ce stade.

### ACQ-005 — Acquisition et mesure

- **ACQ-005.1 — Audit et architecture.** VALIDÉ par le propriétaire. [Audit et proposition](ACQ-005.1-AUDIT.md), PR #319 fusionnée.
- **ACQ-005.2 — Collecte et instrumentation.** TERMINÉ — PR #320 fusionnée ; activation non autorisée. [Schéma, migration, consentement, tests et limites](ACQ-005.2-COLLECTE.md). Collecte désactivée par défaut.
- **ACQ-005.3 — Tableau de bord administrateur.** VALIDÉ — instrumentation et tableau de bord complétés pour revue dans la PR #322. [Avancement et blocages](ACQ-005.3-TABLEAU-DE-BORD.md).
- **ACQ-005.4 — Validation globale avant activation en production.** À traiter séparément. Vérifier la confidentialité, les modalités de conservation, les parcours de bout en bout et les conditions d’activation. Accord explicite requis.

### ACQ-005.3 — Spécification validée : tableau de bord d’acquisition

**Interface et composition**
- Ajouter le quatrième onglet « Acquisition » / « Acquisition » dans AdminView, accessible par `/admin?tab=acquisition`. Réutiliser le garde admin et les composants/styles existants ; ne pas modifier les trois autres onglets ni charger inutilement leurs données. Composant dédié, chargé à la demande. FR/EN, thèmes existants, clavier et responsive.
- Design administratif sobre, fond neutre et accents dorés du design system, chiffres lisibles, graphiques simples, aucune illustration décorative. Desktop : grille compacte, quatre KPI sur une rangée si possible, graphique d’évolution large, tunnel et rétention côte à côte, puis sources et performance des pages côte à côte si la largeur le permet ; campagnes et santé de collecte en bas. Mobile : empilement lisible, tableaux adaptés sans débordement de page. Ne pas multiplier les conteneurs imbriqués.
- Barre de filtres : 7/30/90 jours UTC (30 par défaut), langue et source/page d’entrée lorsque disponibles et autorisées ; actualisation manuelle. Les métriques historiques non filtrables restent explicitement indépendantes des filtres, ou indisponibles. Ne pas afficher 90 jours pour une métrique ne disposant que de 30 jours d’historique ; afficher la couverture réelle.
- KPI : vues publiques, parcours consentis, nouveaux comptes invités, inscriptions permanentes directes. Graphique temporel commutable vues/invités/inscriptions ; axes, dates, valeurs réelles et alternative textuelle accessible. Les volumes ne représentent pas des personnes uniques.
- Tunnel d’activation : choix invités / inscrits directs, création de compte, personnage, première mission lancée, première mission terminée (victoire ou défaite). Distinguer conversion invité en permanent (indicateur séparé, pas nécessairement après une mission), clics CTA et créations après CTA. Afficher les effectifs et taux avec dénominateurs explicites, cohortes et fenêtres échues selon l’audit. Rétention J1/J7 des permanents à la création, mesurée par active_day, avec couverture et limites ; coop observée et non-observée documentées.
- Sources : barres horizontales avec nombres et parts des parcours, catégories et domaines réellement disponibles. Landing pages : tableau des entrées, clics, comptes attribués et taux (même cohorte/fenêtre), par thème et langue ; identifier les créations non attribuées. Campagnes : tableau des UTM approuvées avec entrées et comptes attribués, taux si calculable. Ne pas inventer de campagne, source ou valeur.
- Santé technique : état activé/désactivé/indisponible, date de démarrage processus, compteurs analyticsHealth (attente, capacité, échecs, pertes, erreurs HTTP/purge), portée depuis le démarrage et absence de garantie après crash. État indépendant des filtres.
- États réels : collecte désactivée, schéma absent, aucun historique, chargement, erreur récupérable, effectif insuffisant/masqué, cohorte immature, zéro réel. Aucun exemple fictif en production. Exemples fictifs seulement dans les fixtures/captures isolées. Pas de pourcentage lorsque dénominateur nul, incomplet ou masqué.

**Intégrité, agrégats et confidentialité**
- S’appuyer sur ACQ-005.1-AUDIT.md et ACQ-005.2-COLLECTE.md et vérifier les données effectivement persistées. Les données brutes expirent à 30 jours ; les cohortes invité actuelles ne préservent que les taux journaliers avec seuils. Étendre la conservation à 180 jours aux agrégats effectivement anonymisés utiles (vues, parcours, sources, landing pages, campagnes, activation/conversion/rétention selon faisabilité). Ne pas promettre de reconstruire le passé. Préférer des cohortes non chevauchantes hebdomadaires ou mensuelles quand les faibles volumes le justifient ; définir une politique cohérente de scellement, suppression et restitution. Ne pas cumuler des cellules faibles pour contourner le masquage, ni permettre leur reconstruction par différence de filtres, totaux ou périodes. Décrire les limites et ne pas publier les dimensions non sûres. Une anonymisation effective est une condition préalable, pas une simple suppression des IDs.
- Garantir les dénominateurs historiques, y compris après expiration des invités, et empêcher double comptage entre agrégats et données récentes. Examiner toutes les métriques affectées par la cascade de suppression, pas uniquement le taux de conversion. Tester avec données faibles et cohorte 100/10 puis 90 expirations. Ne pas extrapoler aux non-consentants. Les agrégats déjà scellés ne peuvent être désanonymisés ; retrait/effacement avant anonymisation doit rester effectif dans les limites documentées.
- API agrégée en lecture seule protégée côté serveur par le garde admin ; paramètres allowlistés, périodes bornées, requêtes indexées, aucun identifiant individuel ni export brut. Protéger les faibles effectifs à l’API, pas seulement à l’affichage. Mesurer les performances sur MySQL isolé. Ne pas exposer les données aux joueurs ordinaires ou via cache partagé.
- Migration additive idempotente distincte si nécessaire ; préserver les tables et mécanismes ACQ-005.2. Si une métrique fiable exige un changement d’instrumentation significatif, le documenter et demander validation plutôt que fabriquer un chiffre. Vérifier que la suppression automatique et explicite des comptes reste opérationnelle quand les tables analytics sont absentes/désactivées/en panne ; ne pas sacrifier le droit d’effacement ni masquer les pertes. Si une correction déborde ce lot, la signaler comme bloquante avant activation ACQ-005.4.
- Garder la collecte désactivée par défaut et en production ; aucun déclenchement réel. Pas de refonte du consentement, du gameplay, des landing pages, du catalogue public ou des autres fonctionnalités.

**Acceptation**
- Tests de garde admin (anonyme, invité, joueur, admin), validation paramètres, cohérence des filtres/dénominateurs/cohortes, UTC et maturité, petits effectifs et risques de déduction, dates limites, agrégation idempotente et concurrente, retrait/effacement, purge, 100/10, indisponibilité analytics et collecte désactivée. Fixtures exclusivement fictives sur base isolée.
- Lint, build, suites pertinentes existantes ; captures FR/EN desktop 1440 et mobile 390/320, états peuplé, vide/désactivé et faible effectif. Vérifier également 768 px, thèmes existants, navigation des quatre onglets et absence de régression.
- Documenter formules, fenêtres, couverture, sources des données, politique d’agrégation, limites, migration, tests, captures et sujets restant pour ACQ-005.4 dans un rapport dédié et le suivi de ce fichier. Nouvelle branche depuis main, PR distincte. Pas de fusion, déploiement ni activation. Validation visuelle et technique par le propriétaire avant fusion.

## Contraintes transversales
Respecter AGENTS.md, design actuel, composants et assets existants, FR/EN, mobile et desktop, routes existantes. Ne pas changer le gameplay ni activer la monétisation. Éviter les dépendances et refactorings disproportionnés. Implémentations sur branche dédiée avec PR et tests ; ne pas fusionner ni déployer sans accord.

## Suivi

### ACQ-005.3 — Tableau de bord administrateur

- 29 novembre 2026 — Refonte UX/UI sur la PR #322. Synthèse des sept indicateurs, champs du jeu, graphique temporel accessible, tunnel et sources, tableaux pleine largeur et fiches sur mobile. Lint, tests frontend, test API MySQL et contrôles Chromium. [Captures FR/EN](acq-005-3-captures/README.md#refonte-uxui)

- 29 novembre 2026 — Autorisation complémentaire appliquée sur la PR #322, avec intégration de `main` et de la PR #321. Les KPI, séries, filtres, sources, pages, campagnes, CTA et cohortes d’activation invitées et permanentes s’appuient sur les contributions bornées du nouveau cycle de vie. Le tableau de bord affiche la couverture de collecte et le repli d’effacement signale les pertes. [Rapport, fichiers, limites et vérifications](ACQ-005.3-TABLEAU-DE-BORD.md) · [Captures](acq-005-3-captures/README.md)

- 29 novembre 2026 — **Réalisation partielle en revue dans la [PR #322](https://github.com/HozSensei/KageLegacy/pull/322).** Onglet FR/EN, API admin, cohortes scellées d’activation et de rétention des inscrits directs, conversion des invités et santé du processus. Migration rejouée sur MySQL 8.4 isolé. Tests d’accès, de scellement concurrent et de confidentialité, suite ACQ-005.2 (dont 100/10 après 90 expirations), lint, build, 91 tests frontend et contrôles Chromium. [Fichiers, formules, tests et limites](ACQ-005.3-TABLEAU-DE-BORD.md) · [Captures](acq-005-3-captures/README.md)
- Lors de la première revue, les cascades d’expiration empêchaient de publier des dénominateurs fiables pour les vues, parcours, sources, campagnes, pages, CTA et l’activation invitée. L’intervention complémentaire ci-dessus traite ces points.

### ACQ-005.1 — Audit et proposition soumis à validation

- 29 novembre 2026 — Audit du code sur `main` et proposition documentés dans [ACQ-005.1-AUDIT.md](ACQ-005.1-AUDIT.md). Les statistiques admin et les événements métier existants ne couvrent pas le funnel d’acquisition. L’audit propose une mesure interne agrégée, avec consentement préalable, attribution minimisée, événements métier dédupliqués, conservation bornée et tableau de bord admin.
- **Fichiers** — `docs/ACQ-005.1-AUDIT.md` et `docs/ACQUISITION.md`.
- **Vérifications** — Lecture du parcours dans le code, du schéma MySQL, du panneau admin et de la configuration de publication. Les 19 liens vers le code ont été vérifiés sur la branche de travail. Les tests fonctionnels et la configuration de production restent à vérifier avant mise en œuvre.
- **Décision attendue** — Validation de l’approche, du consentement, des fenêtres de mesure et de la conservation avant toute nouvelle collecte. Aucune instrumentation activée.

### Intervention sur la PR #318

- 29 novembre 2026 — **ACQ-003.1 implémentée sur `codex/acq-003-1`.** Quatre compositions bilingues réutilisent le header, le footer et les CTA. Cartes : éventail, sélection à défilement horizontal et enchaînement Lance de foudre → Frappe opportuniste. RPG : composant de fiche existant alimenté par Akiha, personnage fictif, suivi d’une progression des rangs, de talents du catalogue et des villages. Roguelite : carte schématique avec bifurcation, ressources et boss. Multijoueur : duel contre un deck figé, exemple de salon coopératif et prestige des villages. Les nouveaux visuels utilisent les illustrations et portraits du jeu. [Captures pleine page des quatre thèmes en FR](acq-003-1-captures/README.md).
- **Fichiers ACQ-003.1** — Vues et styles dans `frontend/src/views/landing/`, cadre commun dans `LandingView.vue`, textes et cartes dans `frontend/src/content/themeCopy.js` et `themeCards.js`, dérivés WebP dans `frontend/src/assets/landing/`. Les composants `CardDisplay.vue` et `NinjaProfileCard.vue` proposent respectivement une présentation statique et un emplacement optionnel pour le portrait. Le routeur public et le prérendu chargent les styles de chaque composition. Les contrôles HTML et HTTP sont dans `frontend/scripts/check-public-http.mjs`.
- **Tests ACQ-003.1** — Build Vite, lint frontend/backend, 91 tests frontend et 164 tests du moteur de combat. Contrôles HTTP sur Nginx de production avec API locale, validation des fichiers d’image, statuts et métadonnées des douze URL. Les métadonnées concordent avec `main` et les exemples de cartes concordent avec le catalogue du seed. Chromium a vérifié les huit pages à 320, 390, 768 et 1 440 px, avec et sans JS, ainsi que les hauteurs courtes, la transition au défilement, les liens FR/EN, le clavier, la restitution du focus et les états de session. Les CTA invité et inscription ont été vérifiés sur MySQL isolé en FR et EN jusqu’au wizard puis au hub.
- **Poids public ACQ-003.1** — Transfert initial mesuré à 1 440 × 900, une visite à cache froid par URL française sur chaque build Nginx, avant défilement. Valeurs en kB décimaux, corps de réponse encodés. Accueil 888 → 886, règles 533 → 531, cartes 923 → 538, RPG 793 → 602, roguelite 1 005 → 562, multijoueur 1 019 → 463. Le JS des thèmes augmente d’environ 3 à 11 kB compressés, avec la plus forte hausse sur la fiche RPG. Les images expliquent la baisse du total. Cette comparaison locale dépend du chargement différé de Chromium et ne mesure pas les performances terrain.
- **Limites ACQ-003.1** — La revue visuelle des captures par le propriétaire reste requise. Le débordement des pages de règles à 320 px est déjà présent sur `main`. Les contrôles ont été faits en local avec les configurations de production du front et de Nginx.

- 29 novembre 2026 — **Complément de revue de la PR #318.** Les missions suivent un parcours vertical. Les jalons alternent autour de la ligne sur bureau et se lisent à droite de celle-ci sur mobile. Le carrefour présente deux voies qui rejoignent la finale. Les ressources et les risques sont décrits aux étapes correspondantes. Le multijoueur présente d’abord le PvE coopératif, avec la préparation du salon, les decks et le déroulement d’une mission. Cette partie représente environ 73 à 75 % de la hauteur du contenu éditorial FR aux deux largeurs capturées. Le PvP asynchrone et le prestige suivent. La fiche RPG conserve la progression en escalier et perd son rectangle incliné. Le combo affiche le véritable statut Vulnérable entre les deux cartes.
- **Captures du complément** — Aperçus FR/EN du salon, du combat coopératif et de sa main, du combat solo et du duel de decks. Ils proviennent de l’interface du jeu sur une base MySQL isolée, avec des personnages fictifs et un cadrage qui exclut le code de salon. Les aperçus et la vignette de finale sont optimisés en WebP. Les trois villages ont des couleurs officielles dans le catalogue du jeu, sans illustrations individuelles identifiées dans le dépôt. [Huit captures pleine page mises à jour](acq-003-1-captures/README.md).
- **Fichiers du complément** — Vues publiques et composant d’aperçu sous `frontend/src/views/landing/`, textes FR/EN dans `frontend/src/content/themeCopy.js`, captures WebP sous `frontend/src/assets/landing/` et `docs/acq-003-1-captures/`. Le contrôle `frontend/scripts/check-public-http.mjs` vérifie les éléments prérendus du nouveau parcours, du combo et de la coopération.

- **Tests du complément** — Build Vite, lint backend et frontend, 91 tests frontend, 164 tests du moteur de combat et contrôles HTTP sur la configuration Nginx de production avec une API locale. Les douze URL et leurs métadonnées sont identiques à la version précédente. Chromium a vérifié les huit pages à 320, 390, 768 et 1 440 px avec et sans JS. Contrôles du tracé au défilement, du mode mouvement réduit, des liens FR/EN et du focus clavier. États anonyme, invité et connecté testés, avec inscription, essai invité et reprise jusqu’au hub en FR/EN sur MySQL isolé. Les débordements connus des règles à 320 px se reproduisent à l’identique avant et après.
- **Poids public du complément** — Une visite à cache froid par URL française à 1 440 × 900 sur chaque build Nginx, avant défilement. Corps de réponse encodés en kB décimaux. Cartes 537 → 541, RPG 602 → 604, missions 562 → 543, multijoueur 463 → 525. L’augmentation multijoueur vient des aperçus du jeu. Seule la capture du hero est chargée en priorité. Les autres sont différées et Chromium peut les charger à l’approche de la fenêtre. Mesure synthétique locale et validation visuelle finale en attente.

### Intégration des prototypes Multijoueur et Missions

- 29 novembre 2026 — **En revue sur la PR #318.** Les deux prototypes validés servent de référence de composition. Le rendu public utilise les fiches et jauges de combat, intentions, cartes, objets et blocs de sélection du jeu, alimentés par des données locales. Le parcours illustre une mission B et précise les rangs concernés par les boss. [Captures, inventaire des composants et assets, écarts et validation](acq-003-1-prototypes/README.md).
- Les pages RPG et Cartes et l’accueil conservent leur composition. Ce lot est soumis à revue graphique et technique.

### Finitions graphiques Multijoueur et Missions

- 29 novembre 2026 — **En revue finale sur la PR #318.** Heroes sans panneau englobant, fiches complètes et mains de cinq cartes, étapes coopératives numérotées, séparateur VS natif et villages mis en valeur. La timeline conserve son tracé doré et se termine par une scène panoramique du boss de rang B. [Captures FR/EN et vérifications](acq-003-1-finitions/README.md).

### Ajustements de composition Multijoueur et Missions

- 29 novembre 2026 — **En revue sur la PR #318.** Les heroes présentent uniquement les fiches natives. Le grand éventail de cinq cartes illustre la section des decks. Sur Missions, la fiche ennemie conduit le combat d’ouverture, le tracé bifurque visiblement au carrefour et le boss conserve l’illustration de sa fiche. [Captures FR/EN et vérifications](acq-003-1-composition/README.md).

### Parcours Missions et hero Multijoueur

- 29 novembre 2026 — **En revue sur la PR #318.** Le parcours de la landing Missions réutilise les étapes numérotées et le rail de l’écran Missions du jeu. Le texte du hero Multijoueur est aligné à gauche et surplombe les trois fiches sur toute la largeur du conteneur. [Captures et vérifications](acq-003-1-parcours/README.md).

### Carrefour Roguelite

- 29 novembre 2026 — **En revue sur la PR #318.** Les étapes classiques de la timeline sont éditoriales. Le carrefour représente les deux sentiers d’une mission B avec leurs nombres de combats et leurs multiplicateurs d’XP de fin tirés de la configuration du jeu. [Captures FR/EN et vérifications](acq-003-1-carrefour/README.md).

### Historique
- Initialisation : ACQ-001 prête pour audit ; ACQ-002 à ACQ-005 non validées. Aucun changement applicatif effectué.
- 28 novembre 2026 — **ACQ-001, audit réalisé.** [Rapport et plan priorisé](ACQ-001-AUDIT.md). La landing publique est `/`. En production, le HTML brut ne contient aucun contenu de page et les URL robots/sitemap renvoient le shell SPA. Le rapport recommande le prérendu statique des pages publiques FR/EN.
- **Tests ACQ-001** — Build Vite réussi, sondages HTTP en production, vérification Chromium sur mobile émulé et desktop, contrôle axe sur la landing FR et parcours invité jusqu’au wizard avec API simulée.
- **Vérifications restantes** — Création effective de compte et suite de l’onboarding sur environnement isolé, mesures de terrain, données de conversion et état d’indexation dans Search Console. Le plan dépend de la validation du propriétaire.
- **Fichiers** — `docs/ACQUISITION.md` et `docs/ACQ-001-AUDIT.md`. À la clôture de l'audit, ACQ-002 à ACQ-005 étaient au stade de proposition.

- 28 novembre 2026 — PR #314 fusionnée, ACQ-001 approuvée. ACQ-002 validée avec structure symétrique /fr/ et /en/. ACQ-003 à ACQ-005 restent des propositions.

- 28 novembre 2026 — **ACQ-002 implémentée sur `codex/acq-002`, en revue.** Le build Vite prérend l’accueil et les règles en FR/EN à partir des vues Vue, de leurs traductions et du Markdown existant. Ces pages incluent leurs styles, leurs liens et leurs métadonnées dès la réponse HTML. Le JavaScript de l’application hydrate le contenu et vérifie ensuite la session sur les pages publiques. Les vues privées sont chargées à la demande.
- **URL et métadonnées** — `/fr/`, `/en/`, `/fr/regles` et `/en/rules` sont les quatre URL canoniques. `/` répond 302 vers `/fr/` et sert de cible `x-default` pour les accueils. Les règles utilisent `/fr/regles` comme `x-default`. `/rules` répond 301 vers `/fr/regles`. Les redirections HTTP conservent les paramètres de requête, et les liens de langue préservent les fragments lors de la navigation Vue. Un choix de langue mémorisé ne redirige pas une URL localisée. Une session authentifiée continue d’accéder au hub selon le garde existant. Les anciens fragments FR/EN des règles restent valides.
- **Publication SEO** — Sitemap limité aux quatre URL indexables, fichier robots autorisant l’exploration et déclarant le sitemap, Open Graph avec une illustration existante publiée à une URL stable, `noindex` pour les entrées utilitaires et privées, 404 HTTP pour URL et assets absents. L’ajout de JSON-LD `VideoGame` a été évalué et différé. Les contenus visibles alimentent déjà les métadonnées, et aucun résultat enrichi spécifique à ce type n’a été identifié pour ces pages.
- **Fichiers** — Entrées de build et contrôles HTTP dans `frontend/scripts/`, rendu dans `frontend/src/prerender.js`, métadonnées dans `frontend/src/publicPages.js`, navigation et bootstrap dans `frontend/src/router/`, `frontend/src/main.js` et `frontend/src/i18n.js`. Les vues publiques, leurs composants de navigation et le panneau mobile ont été adaptés. `docker/nginx.conf` définit les redirections, les 404 et les entrées SPA.
- **Tests** — Build Vite, ESLint frontend/backend, 91 tests frontend et suites backend `test:guest-cleanup`, `test:google-auth` et `test:combat-engine` réussis. `node frontend/scripts/check-public-http.mjs http://localhost:31882` a vérifié HTML brut, langues, métadonnées, liens, ancres, image et assets, redirections et paramètres, robots/sitemap, noindex, 404 et proxy API. Le test a utilisé la configuration Nginx de production avec une écoute locale, le build frontend et le backend en mode production sur MySQL isolé. L’image monolithique n’a pas été construite jusqu’au bout dans cet environnement après un échec de confiance TLS d’Alpine et une saturation du disque.
- **Navigateur et comptes** — Chromium à 320 px a vérifié les quatre pages sans JavaScript puis après hydratation, les liens FR/EN, les paramètres et fragments, l’absence de débordement horizontal, le focus clavier et Échap du menu, ainsi que le mouvement réduit. Axe n’a signalé aucune violation sur l’accueil FR testé. Sur MySQL isolé, Chromium a couvert en FR/EN le CTA invité, l’inscription courriel, le rechargement avec session, l’expiration simulée en base, la conversion par formulaire et la création de personnage jusqu’au hub. Aucun compte de test en production.
- **Comparaison synthétique** — Trois visites par version à cache froid sous Chromium, viewport 320 px, ralentissement CPU ×4, latence 150 ms, débit descendant 1,6 Mbit/s, avec une réponse de session simulée de même délai. Sur l’accueil FR, JavaScript transféré d’environ 379 à 207 kB (−45 %). LCP médian d’environ 6,3 à 4,2 s sur cette série, avec une dispersion importante. Ces mesures locales ne renseignent pas les Core Web Vitals de terrain.
- **Après déploiement autorisé** — Vérifier dans Search Console la lecture du sitemap, les canoniques, la couverture FR/EN et les 404. Contrôler l’aperçu WebP sur les plateformes de partage et suivre les Web Vitals de terrain lorsque le volume le permettra. ACQ-003 à ACQ-005 restent des propositions.

- 28 novembre 2026 — PR #315 fusionnée ; déploiement signalé par le propriétaire (non vérifié indépendamment). ACQ-002.1 validée suite à la redirection publique indésirable constatée en production.

- 28 novembre 2026 — **ACQ-002.1 implémentée sur `codex/acq-002-1`.** Les accueils et les règles restent accessibles aux joueurs connectés. Les accueils proposent « Reprendre ma partie » / « Resume playing » vers `/home` après résolution d’une session valide. Les actions invité et inscription sont absentes du HTML prérendu et de l’interface tant que la session est en cours de vérification. Le texte neutre réserve la place du CTA. Une erreur ou un délai de huit secondes termine la vérification. Le point d’entrée invité réutilise une session valide si le navigateur en possède déjà une.
- **Fichiers ACQ-002.1** — Bootstrap et store de session, landing, pied de page et traductions FR/EN sous `frontend/src/`, contrôle SEO dans `frontend/scripts/check-public-http.mjs`, route d’authentification et test d’intégration dans `backend/src/routes/auth.js` et `backend/scripts/testPlayerCharacter.js`.
- **Tests ACQ-002.1** — Build Vite, ESLint et 91 tests frontend, contrôle HTTP SEO sur Nginx local, suites backend `test:player-character` et `test:guest-cleanup`. Chromium à 320 et 1 440 px sur MySQL isolé a couvert l’accès direct et la navigation client FR/EN, les sessions anonyme, connectée, invitée et expirée, une réponse lente, une erreur réseau et le délai maximal. Contrôles du CTA sans flash, du maintien de l’URL, de la reprise vers le hub ou la création de personnage et des redirections login/register. La réutilisation du même compte et de la même session est couverte par le test d’intégration. Vérifications effectuées en local, sur la configuration Nginx de production et une API de test. La validation en production reste à faire après un déploiement autorisé.

- ACQ-003 validée par le propriétaire : quatre thèmes, huit pages FR/EN. Diagnostic HTTP production fourni par Codex conforme ; échec de l’outil Web ChatGPT non expliqué, investigation suspendue sans changement Cloudflare. ACQ-005 à envisager avant ACQ-004, sans autorisation d’implémentation à ce stade.

- 28 novembre 2026 — **ACQ-003 implémentée sur `codex/acq-003`.** Les quatre thèmes sont accessibles en FR et EN via les accueils et les pieds de page publics. Les contenus reprennent les mécaniques exposées dans le jeu, notamment le choix du village dans la création de personnage et les duels contre des decks figés pilotés par le serveur. Les pages réutilisent le header, le footer, les illustrations, les cartes de présentation et les CTA de la landing existante.
- **Fichiers ACQ-003** — Contenus dans `frontend/src/content/themeCopy.js`, mise en page dans `frontend/src/views/LandingView.vue`, liens dans `frontend/src/components/layout/SiteFooter.vue`, routes et navigation dans `frontend/src/router/`. Registre SEO dans `frontend/src/publicPages.js`, génération et contrôles HTTP dans `frontend/scripts/`, service des pages et redirection des barres finales dans `docker/nginx.conf`. Le sitemap contient douze URL. Pour chaque nouveau thème, `x-default` pointe vers la version française.
- **Tests ACQ-003** — Build Vite, lint frontend et backend, 91 tests frontend, suites backend `test:unit`, `test:combat-engine` et `test:player-character`, contrôle HTTP sur Nginx local et API réelle. Vérification des douze URL prérendues, métadonnées, liens FR/EN, illustrations, sitemap, redirections, 404, noindex et proxy API. Chromium à 320 et 1 440 px a vérifié l’accès direct, le rendu sans JavaScript, l’hydratation, la navigation client et le changement de langue. Les états anonyme, connecté et invité ont été simulés sur les huit pages, ainsi qu’une session lente et la restitution du focus au clavier sur mobile. Sur MySQL isolé, Chromium a couvert les CTA invité et inscription en FR et EN, l'accès public avec session et la reprise vers le wizard puis le hub.
- **Limites ACQ-003** — À 320 px, le débordement horizontal des deux pages de règles est identique à celui mesuré sur `main` (386 px de largeur de contenu en FR, 371 px en EN avec le navigateur testé). Les contrôles ont utilisé le build local, Nginx et le backend en configuration de production. Les contrôles d'indexation et d'aperçu de partage en production restent à effectuer après un déploiement autorisé.

- 29 novembre 2026 — ACQ-003.1 validée par le propriétaire après revue des captures des landing pages. La fiche personnage personnalisable existante doit être exploitée pour la page RPG. Priorité à la qualité visuelle avant les prochaines demandes d'acquisition.

- 29 novembre 2026 — Revue des captures ACQ-003.1 : corrections ciblées validées (timeline verticale, priorité coopération et vrais combats, fiche RPG sans rectangle incliné, villages et combo). Validation visuelle finale en attente.

- 29 novembre 2026 — Validation graphique finale par le propriétaire ; PR #318 fusionnée (vérifiée via GitHub). ACQ-003/003.1 clôturées. ACQ-005 priorisée, ACQ-004 différée ; réutilisation future de la collection existante. Le premier lot ACQ-005 commence par l’audit et la proposition de mesure, sans nouvelle collecte avant validation de l’approche.

### ACQ-005.2 — Collecte et instrumentation

- 29 novembre 2026 — Consentement et préférences FR/EN, attribution limitée et événements serveur, migration MySQL additive, purge et retrait. Validation sur base isolée. Les fichiers, résultats et limites sont décrits dans le [rapport d’implémentation](ACQ-005.2-COLLECTE.md), avec les [captures desktop et mobile](acq-005-2-captures/README.md). Collecte désactivée par défaut. En revue sur la branche `codex/acq-005-2`.

- 29 novembre 2026 — **Revue technique de la PR #320.** Branche synchronisée avec `main` après fusion de la PR #319. Préférences accessibles depuis le pied de page et les paramètres du compte. Consentement par navigateur, parcours successifs, attribution initiale figée et retrait hors ligne prioritaire. La cohorte test de 100 invités reste à 10 % après 90 expirations. Migration rejouée sur MySQL isolé. [Schéma, garanties, tests et limites](ACQ-005.2-COLLECTE.md) · [Captures FR/EN](acq-005-2-captures/README.md). Collecte désactivée en production.

- 29 novembre 2026 — PR #320 fusionnée (92a5628a0caef63b96b9a1048459c08af5044281, vérifiée via GitHub). ACQ-005.3 validée : composition du tableau de bord, agrégats historiques, protection des faibles effectifs et couverture explicite. ACQ-005.4 reste à traiter avant activation.
