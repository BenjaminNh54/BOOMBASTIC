
'use strict';

class ExplosionManager {
  constructor({ gameManager }) {
    this.gameManager = gameManager;
  }

  reset() {}

  tick() {
    const living = this.gameManager.getLivingPlayers();

    const now = Date.now();

    for (const p of living) {
      for (const [potatoId, potato] of p.potatoes.entries()) {
        if (potato.expiresAt <= now) {
          this.explodePotato(p, potato);
        }
      }
    }
  }

  explodePotato(p, potato) {
    // 1 explode
    // 2 porteur eliminated
    // 3 other potatoes disappear
    // 4 bonuses lost
    const now = Date.now();

    // broadcast explosion (no radial elimination per spec)
    this.gameManager.uiManager.broadcastEvent('potato_exploded', {
      gameId: this.gameManager.gameId,
      potatoId: potato.id,
      carrierId: p.id,
      at: now
    });

    // eliminate carrier
    p.alive = false;
    p.spectator = true;

    // clear potatoes
    p.potatoes.clear();

    // bonuses lost
    p.bonusStoredSec = 0;
    p.currentTask = null;

    this.gameManager.uiManager.broadcastEvent('player_eliminated', {
      gameId: this.gameManager.gameId,
      playerId: p.id
    });
  }
}

module.exports = { ExplosionManager };
