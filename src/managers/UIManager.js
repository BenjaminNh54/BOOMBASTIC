
'use strict';

const { frame } = require('../shared/protocol');

class UIManager {
  constructor({ gameManager }) {
    this.gameManager = gameManager;
    this.startAt = Date.now();
  }

  broadcastEvent(event, data) {
    const payload = frame(event, data);
    for (const p of this.gameManager.players.values()) {
      if (p.ws) p.ws.send(payload);
    }
  }

  broadcastHUD() {
    const now = Date.now();
    const elapsedSec = Math.floor((now - this.startAt) / 1000);

    const living = this.gameManager.getLivingPlayers();
    const hud = {
      gameId: this.gameManager.gameId,
      livingCount: living.length,
      elapsedSec,
      boosts: this.summarizeBoostsForHUD(),
      players: this.summarizePlayersForHUD()
    };

    for (const p of this.gameManager.players.values()) {
      if (!p.ws) continue;
      p.ws.send(frame('hud', hud));
    }
  }

  summarizeBoostsForHUD() {
    const arr = [];
    for (const b of this.gameManager.boostManager.getBoosts().values()) {
      arr.push({ boostId: b.id, type: b.type, x: b.x, y: b.y });
    }
    return arr;
  }

  summarizePlayersForHUD() {
    const out = [];
    const now = Date.now();
    for (const p of this.gameManager.players.values()) {
      out.push({
        id: p.id,
        userName: p.userName,
        alive: p.alive,
        spectator: p.spectator,
        x: p.x,
        y: p.y,
        potatoes: Array.from(p.potatoes.values()).map(pt => ({
          potatoId: pt.id,
          timerMsLeft: pt.msLeft(now),
          bonusConsumedStoredMs: pt.bonusConsumedStoredMs
        })),
        bonusStoredSec: p.bonusStoredSec,
        missionsCompleted: p.missionsCompleted,
        activeBoosts: Array.from(p.activeBoosts.values()).map(b => ({
          type: b.type,
          endsInMs: Math.max(0, b.endsAt - now)
        }))
      });
    }
    return out;
  }
}

module.exports = { UIManager };
