
'use strict';

const { frame } = require('../shared/protocol');
const { attachClientHandlers } = require('./wsHandlers');
const { assignBotsIfNeeded } = require('./botJoiner'); // placeholder

class Lobby {
  constructor({ gameManager, wss }) {
    this.gameManager = gameManager;
    this.wss = wss;
  }

  attach() {
    this.wss.on('connection', (ws, req) => {
      const parsed = urlParseQuery(req.url);
      const userName = parsed.userName || 'player';
      const userId = parsed.userId || `u_${Math.random().toString(16).slice(2)}`;

      const player = this.gameManager.createOrGetPlayer({
        userId,
        userName,
        isBot: false,
        ws
      });

      ws.on('message', (raw) => {
        let msg = null;
        try { msg = JSON.parse(raw); } catch { return; }
        if (!msg || !msg.event) return;
        attachClientHandlers(this.gameManager, ws, player, msg);
      });

      ws.on('close', () => {
        this.gameManager.handleDisconnect(player);
      });

      ws.send(frame('connected', { playerId: player.id, userName: player.userName }));
      ws.send(frame('lobby_status', this.gameManager.getLobbyStateSnapshot()));
    });
  }
}

function urlParseQuery(reqUrl) {
  const out = {};
  const qIndex = reqUrl.indexOf('?');
  if (qIndex === -1) return out;
  const query = reqUrl.slice(qIndex + 1);
  query.split('&').forEach((kv) => {
    const [k, v] = kv.split('=');
    if (!k) return;
    out[decodeURIComponent(k)] = decodeURIComponent(v || '');
  });
  return out;
}

module.exports = { Lobby };
