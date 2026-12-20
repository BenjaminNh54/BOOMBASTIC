
# BOOMBASTIC (Patatexplosive) — Server + Client prototype (WSS)

Ce projet contient :
- un **serveur Node.js** WSS (et aussi HTTP pour servir le client)
- un **client HTML/CANVAS** minimal (prototype) qui affiche le HUD et permet :
  - déplacer (clic)
  - accepter une mission
  - sélectionner une cible et une patate puis transmettre

## Lancer (Free / sans vraie DB)
```bash
cd boomabastic_server
npm install
npm start
```

Puis ouvrir :
- http://localhost:8080/

## Paramètres
Modifiables via variables d’environnement :

- PORT (default 8080)
- TICK_MS (default 50)
- PLAYER_COUNT (default 12)
- LOBBY_DURATION_MS (default 10000)
- BOTS_ENABLED (default true)
- DB_ENABLED (default false)

## Notes
- “AlwaysData FREE” est actuellement **un stub** (stockage en mémoire).
- Les “mini-jeux” de missions sont simulés : un client peut envoyer `mission_action` avec `{ ok:true }`.
