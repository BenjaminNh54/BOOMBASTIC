
'use strict';

const { WebSocketServer } = require('ws');
const url = require('url');

const config = require('./shared/config');
const { createDB } = require('./db/db');
const { GameManager } = require('./game/GameManager');
const { Lobby } = require('./game/Lobby');

async function main() {
  const serverPort = config.PORT || 8080;

  const wss = new WebSocketServer({ port: serverPort });

  const db = config.DB_ENABLED ? await createDB() : null;

  const gameManager = new GameManager({
    tickMs: config.TICK_MS,
    playerCountTarget: config.PLAYER_COUNT,
    lobbyDurationMs: config.LOBBY_DURATION_MS,
    botsEnabled: config.BOTS_ENABLED,
    db
  });

  const lobby = new Lobby({ gameManager, wss });

  lobby.attach();
  console.log(`[SERVER] WSS listening on ws://localhost:${serverPort}`);
}

main().catch((err) => {
  console.error('[SERVER] Fatal error:', err);
  process.exit(1);
});
