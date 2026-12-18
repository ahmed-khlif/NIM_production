# Évaluation isolée du moteur de façonnage

Source : apps.rar, SHA-256 8b728a29d2e9f66955a0e1e324198fe8c7de3496511eab34fd6f6f2b55f9009b.
Le script transpile les trois modules originaux, neutralise uniquement le décorateur NestJS (pas de service ni de base), compare la méthode BFD interne à optimize(), puis vérifie les quantités, la capacité et les limites de stock. HiGHS est absent dans cet environnement ; les résultats concernent le repli entier interne.
Commande : `NODE_PATH=$(npm root -g) node validation/benchmarks/run.cjs /chemin/api/src/faconnage > results.json` (Node.js et TypeScript requis). 21 répétitions après un premier passage. Le fichier JSON conserve les entrées, plans, mesures, diagnostics et deux refus de demandes irréalisables. Il ne remplace pas les tests du monorepo. Pour reproduire les conditions, utiliser un environnement isolé sans module HiGHS.

## Nouvelle campagne
`run-comparison.cjs` et `GUIDE_TESTS.md` fournissent le protocole complet de comparaison sur le dépôt. Les résultats historiques (`results.json`, `summary.csv`) restent la source des graphiques du rapport. Les sous-dossiers `verification_reference` et `verification_extended` contiennent une nouvelle exécution réelle sans HiGHS, avec des mesures distinctes. Le journal `highs_unavailable.log` montre le refus explicite de la campagne HiGHS sur l'environnement isolé. Ne pas fusionner les temps des deux campagnes.
