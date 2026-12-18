# Trait de scie par profil

Le catalogue `MaterialProfile` est la source de vérité du trait de scie (`kerfMm`).
La migration `20261128120000_add_material_profile_kerf` ajoute ce champ avec une
valeur sûre de `3 mm` pour les profils existants et les nouveaux profils.

Dans `Paramètres → Catalogue des profils matière`, l’administrateur peut modifier
la valeur par défaut du profil. Lors de la mise en barres, cette valeur est
préremplie pour chaque profil sélectionné. Elle reste modifiable pour tenir
compte d’une lame ou d’un réglage particulier ; la valeur envoyée est alors
conservée dans l’entrée JSON du plan de coupe.

Le serveur recalcule toujours la valeur effective depuis le catalogue lorsqu’une
requête ne fournit pas de surcharge. Le kerf est compté une fois par pièce
coupée dans le solveur et dans les métriques de chute. Il ne représente pas une
réservation de stock.

Les imports Excel peuvent contenir une colonne facultative `Trait de scie (mm)`
(ou `Kerf (mm)`). Si elle est absente, une mise à jour conserve la valeur déjà
enregistrée ; une nouvelle ligne utilise 3 mm.
