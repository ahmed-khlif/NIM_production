# NIM Production API collections - Sprints 1 to 4

These collections are ready to import into Postman. They use the session cookies issued by the API; no Bearer token is required.

For report evidence only, use `NIM_Report_API_Captures_All_Sprints_With_Setup.collection.json` with `NIM_Sprints_Local.postman_environment.json`. The larger consolidated collection remains available for the full platform workflow.

## Files

- `NIM_Report_API_Captures_All_Sprints_With_Setup.collection.json` - only the eight report API captures plus the minimum setup requests required to create their data.
- `NIM_All_Sprints_Complete_Postman.collection.json` - the complete platform workflow for all four sprints.

- `NIM_Sprints_Local.postman_environment.json` - shared local variables and captured IDs.
- `NIM_Sprint1_Complete_Postman.collection.json` - authentication, settings, users, clients, machines, material profiles, and offers.
- `NIM_Sprint2_Complete_Postman.collection.json` - pieces, import preview, faconnage preparation/optimization, cutting plans, proposal validation, and cutting bars.
- `NIM_Sprint3_Complete_Postman.collection.json` - bar assignment, planning events, operator tablet sessions, production start/finish, and monitor.
- `NIM_Sprint4_Complete_Postman.collection.json` - quality controls, dispositions, deviation approval, history, dashboard, production non-conformities, and notifications.

## Collections limitees aux captures API du rapport

Ces collections ne contiennent que les deux scénarios API retenus pour chaque sprint :

- `NIM_Report_API_Only_Local.postman_environment.json` - environnement avec les identifiants prérequis et les identifiants capturés.
- `NIM_Sprint1_Report_API_Only_Postman.collection.json` - connexion administrateur et création d'une affaire `DRAFT`.
- `NIM_Sprint2_Report_API_Only_Postman.collection.json` - optimisation et validation sélective d'une proposition.
- `NIM_Sprint3_Report_API_Only_Postman.collection.json` - création du créneau puis cycle démarrage/clôture de production.
- `NIM_Sprint4_Report_API_Only_Postman.collection.json` - contrôle qualité puis décision de refabrication `REMAKE`.

Les dossiers nommés `REPORT API 1` et `REPORT API 2` correspondent aux deux captures à insérer dans le rapport. Sprint 3 utilise deux requêtes HTTP dans le deuxième scénario (démarrage puis clôture) et Sprint 4 utilise deux requêtes HTTP dans le deuxième scénario (demande puis décision) ; elles constituent une seule preuve fonctionnelle chacune.

Les collections API-only des Sprints 2, 3 et 4 commencent par une requête `SETUP - Admin login` qui n'est pas une capture du rapport. Les données métier nécessaires (affaire, pièces, barres, machine, opérateur et unités qualité) doivent toutefois exister déjà : renseigner les variables d'identifiants vides dans l'environnement ou exécuter les collections complètes des sprints précédents. Le cookie `nim_session` doit rester activé dans Postman.

## Run order

1. Start PostgreSQL and apply migrations without resetting the database:

   `pnpm --filter @nim/api exec prisma migrate deploy`

2. Start the API:

   `pnpm --filter @nim/api dev`

3. For report screenshots, import `NIM_Report_API_Captures_All_Sprints_With_Setup.collection.json` and `NIM_Sprints_Local.postman_environment.json` into Postman.
4. Select `NIM Production - Sprints 1-4 - Local`. Keep credentials private and never show them in screenshots.
5. Run the report-capture collection from top to bottom. Capture only requests named `REPORT API 1` and `REPORT API 2`; skip requests named `SETUP` when collecting report evidence.
6. Keep Postman's cookie jar enabled. The API uses `nim_session` for the main application and `nim_operator_session` for the tablet flow.

## Important behavior

- The collections create uniquely named test clients, users, machines, offers, and profiles using the current timestamp.
- Sprint 2 validates one proposal and then checks duplicate validation with the expected `409` response. It cancels the remaining draft proposals afterward.
- Sprint 3 creates a two-unit production piece, validates one cutting bar, assigns it to a new machine, schedules it, starts and finishes a tablet production run, and leaves both units ready for Sprint 4 quality control.
- Sprint 4 expects Sprint 3 to have produced `QUALITY_PENDING` units. It validates one conform unit and one non-conform unit, then requests and approves a deviation for the non-conform unit.
- Binary export and image-upload routes are intentionally represented by the existing API tests and documentation; these collections focus on JSON workflows that can run on any local machine without a repository-specific file path.
- If a collection is run independently, replace the shared ID variables with valid IDs from the local database or run the preceding sprint first.

## Optional Newman execution

Newman is not required by the repository and may not be installed. If it is available, run each collection with the shared environment:

```powershell
newman run .\tests\api\NIM_Sprint1_Complete_Postman.collection.json -e .\tests\api\NIM_Sprints_Local.postman_environment.json
newman run .\tests\api\NIM_Sprint2_Complete_Postman.collection.json -e .\tests\api\NIM_Sprints_Local.postman_environment.json
newman run .\tests\api\NIM_Sprint3_Complete_Postman.collection.json -e .\tests\api\NIM_Sprints_Local.postman_environment.json
newman run .\tests\api\NIM_Sprint4_Complete_Postman.collection.json -e .\tests\api\NIM_Sprints_Local.postman_environment.json
```

Never commit real passwords, cookies, exported production data, or screenshots containing secrets.
