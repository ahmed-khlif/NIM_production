# NIM Production — validation du Sprint 2

## 1. Préparation (Windows PowerShell)
Utiliser le dépôt complet de NIM Production, avec ses dépendances déjà installées. L'archive `apps.rar` seule ne contient pas le monorepo complet. Depuis la racine contenant `pnpm-workspace.yaml` :

```powershell
pnpm install --frozen-lockfile
pnpm --filter @nim/api exec node -e "import('highs').then(async m=>{const h=await (m.default??m)();console.log('HiGHS createModel:',typeof h.createModel);if(typeof h.createModel!=='function')process.exitCode=1}).catch(e=>{console.error(e);process.exitCode=1})"
```

Extraire le dossier `validation/benchmarks` dans le dépôt. Les exemples suivants supposent `apps/api` ; si le dossier est `api`, remplacer ce chemin. Ne pas installer un autre solveur ni modifier le moteur pour forcer un résultat.

## 2. Comparaison reproductible du moteur

```powershell
node .\validation\benchmarks\run-comparison.cjs .\apps\api --mode both --suite reference --reps 21 --out .\validation\results-reference
node .\validation\benchmarks\run-comparison.cjs .\apps\api --mode both --suite extended --reps 3 --out .\validation\results-extended
```

Le script utilise le BFD existant, puis le moteur avec HiGHS neutralisé uniquement dans l'instance de test (repli réel), puis le moteur normal. Il transpile les sources d'origine dans un répertoire temporaire sous l'API pour que le chargement du solveur utilise les dépendances du projet. Aucun changement permanent du code métier, aucune base et aucun appel HTTP. L'environnement est enregistré avec les empreintes SHA-256 des sources. Sans HiGHS, `--mode both` et `--mode full` échouent explicitement ; `--mode internal` permet de reproduire les essais préliminaires.

La suite reference reprend les huit entrées de l'étude initiale (4–24 pièces). La suite extended ajoute 75, 120, 144 et 320 pièces, indépendamment des totaux du rapport. Les résultats comprennent les plans complets, les mesures individuelles, `summary.csv`, les statuts, la méthode réellement retenue et le nombre d'itérations de génération de colonnes. Les assertions vérifient chaque plan et les deux refus attendus. Les temps correspondent au moteur isolé, pas à l'application entière ; l'optimisation complète réalise plus de traitements que BFD seul. Le cas I2 à trait nul est un test théorique du moteur, pas une requête API valide.

Interpréter `method` (pas seulement `solver`) : HIGHS_MILP_EXHAUSTIVE = résolution entière HiGHS ; COLUMN_GENERATION_MILP = génération de colonnes suivie de résolution entière ; PATTERN_INTEGER_SEARCH_FALLBACK = recherche interne ; BEST_FIT_DECREASING_FALLBACK = repli BFD. Si la génération de colonnes n'est pas observée, ne pas la déclarer testée. Un statut FEASIBLE n'est pas une preuve d'optimalité globale. Conserver les résultats originaux et les nouveaux résultats séparément.

## 3. Tests automatisés du projet

```powershell
pnpm --filter @nim/api exec vitest run test/faconnage.optimizer.test.ts test/cutting-optimizer-execution.test.ts test/faconnage.service.test.ts test/cutting-bars.service.test.ts
```

Puis, si souhaité, `pnpm --filter @nim/api test`. Les tests du service emploient des mocks ; leur réussite ne remplace pas la vérification HTTP sur une base de test. Garder le journal d'exécution. Ne pas utiliser de données de production.

## 4. Deux tests API à illustrer dans le rapport

Démarrer l'application selon son README local et utiliser une base de développement/test. Créer une affaire de test, un profilé actif (par exemple IPE200 si disponible), et trois repères de 2 400, 1 800 et 1 200 mm, chacun de quantité 6. Tous les exemplaires doivent être disponibles, sans barre ni affectation existante. Utiliser une session administrateur ou responsable de production. Les routes sont celles du contrôleur, à préfixer selon l'URL réelle de l'API. Le plus simple : ouvrir les DevTools du navigateur, onglet Network, conserver les requêtes lors des actions. Les cookies de session et l'origine autorisée sont ainsi utilisés par le navigateur. Ne jamais afficher les cookies, jetons ou mots de passe dans les captures.

### Test API 1 — Calcul du plan de coupe
Dans l'écran façonnage, sélectionner le profilé, le format brut 6 000 mm et le trait de scie de 3 mm (sans limite de quantité), puis calculer. Requête observée : POST `/offers/{offerId}/faconnage/optimize`.

Exemple du corps de la demande, à adapter au profilé réel :

```json
{"profiles":[{"profile":"IPE200","kerfMm":3,"requirements":[{"lengthMm":2400,"quantity":6},{"lengthMm":1800,"quantity":6},{"lengthMm":1200,"quantity":6}],"rawLengths":[{"lengthMm":6000}]}]}
```

Attendu : réponse de succès, plan DRAFT, propositions couvrant 18 exemplaires exactement. Pour une solution à six barres, vérifier 36 000 mm bruts, 32 454 mm consommés trait inclus et 3 546 mm résiduels (90,15 % d'utilisation). Six barres sont optimales pour ce cas (borne inférieure 6 et plan réalisable). BFD seul produit sept barres ; si le moteur normal retourne un autre plan, conserver son vrai diagnostic et analyser l'écart au lieu de modifier les chiffres. Photographier la requête/réponse utile dans Network, avec les diagnostics et le résumé, sans secret. Enregistrer `images/sprint2_nim/sprint2_api_1.png` dans le projet Overleaf.

### Test API 2 — Validation sélective
À partir du plan obtenu, sélectionner une seule proposition dans l'interface et confirmer. Requête observée : POST `/offers/{offerId}/faconnage/plans/{planId}/validate`, avec `{"proposalIds":["<identifiant réel de la proposition>"]}`.

Attendu : seule la barre sélectionnée est matérialisée, le plan demeure PARTIALLY_VALIDATED si des propositions restent, les exemplaires correspondants ne sont plus disponibles pour une seconde attribution. Vérifier le nombre de barres créées (1), la liste et les états après actualisation. Vérifier séparément qu'une répétition ne crée pas de doublon. Capturer le résultat réel et l'enregistrer `images/sprint2_nim/sprint2_api_2.png`. Ne pas présenter un test comme réussi sans exécution.

## 5. Cinq captures d'interface (même affaire de test)
- sprint2_ui_1.png : liste des pièces et exemplaires.
- sprint2_ui_2.png : aperçu d'import (avant confirmation, sur une affaire de test distincte si nécessaire).
- sprint2_ui_3.png : préparation du façonnage et formats bruts.
- sprint2_ui_4.png : résultat du calcul et indicateurs.
- sprint2_ui_5.png : sélection/validation des propositions.
Les fichiers sont attendus dans `images/sprint2_nim/`. Les preuves API et interface restent à réaliser sur ton application réelle.

## 6. Éléments à transmettre pour la mise à jour finale
Les deux dossiers de résultats (JSON et CSV), la sortie du test HiGHS, le journal Vitest, les deux captures API et les cinq captures UI. L'étude du rapport sera actualisée à partir de ces preuves, avec un tableau et deux graphiques, sans ajouter de détails de code au texte académique.
