# Façonnage — règles physiques du calcul

## Convention appliquée

Chaque unité de pièce consomme sa longueur nominale plus le `kerfMm` mesuré pour le profil et la machine utilisés :

```text
longueur consommée = longueur de la pièce + trait de scie
```

Le trait de scie est compté une fois par pièce coupée. Il n’existe pas de valeur par défaut dans NIM : le responsable doit saisir la mesure par profil avant de lancer l’optimisation. La valeur acceptée est un entier compris entre 1 et 100 mm.

La même règle est utilisée par :

- le remplissage heuristique ;
- la génération exhaustive des motifs ;
- la génération de colonnes et le solveur HiGHS ;
- la recherche exacte de secours ;
- les métriques `utilisé`, `chute`, rendement et les aperçus de barres.

Une pièce de longueur `L` ne peut donc être placée dans une matière brute que si `L + kerfMm <= longueur brute`. Les quantités de matière brute restent une limite de calcul facultative : elles ne constituent pas une réservation de stock.

## Persistance et traçabilité

Le snapshot `kerfMm` est conservé dans l’entrée et le résultat JSON du `CuttingPlan`, et il est repris dans l’événement d’historique de l’optimisation. Les barres matérialisées continuent d’utiliser les longueurs, coupes et métriques persistées du plan ; aucune donnée de production historique n’est modifiée par ce correctif.

## Limite volontaire

NIM ne classe pas encore automatiquement la chute en « chute réutilisable » et « chute rebut ». Aucun seuil métier officiel n’ayant été fourni, aucun seuil arbitraire n’est encodé. Cette règle devra être validée par l’atelier avant d’être ajoutée au contrat de calcul et aux rapports d’approvisionnement.
