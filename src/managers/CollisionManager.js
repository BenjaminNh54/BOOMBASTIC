
'use strict';

class CollisionManager {
  constructor({ gameManager }) {
    this.gameManager = gameManager;
    this.pickupDistance = 3.5;
    this.transmitDistance = 3.5;
    this.botDecisionCooldownMs = 400;
    this.nextBotDecisionAt = 0;
  }

  tick() {
    const now = Date.now();

    // update boosts expiration
    for (const p of this.gameManager.players.values()) {
      if (p.alive) {
        this.gameManager.boostManager.applyExpired(p);
      }
    }

    // bot movement/AI
    if (now >= this.nextBotDecisionAt) {
      this.nextBotDecisionAt = now + this.botDecisionCooldownMs;
      this.runBotsAI();
    }

    // boost pickup by contact
    const boosts = this.gameManager.boostManager.getBoosts();
    for (const p of this.gameManager.getLivingPlayers()) {
      for (const [boostId, b] of boosts.entries()) {
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        if (Math.hypot(dx, dy) <= this.pickupDistance) {
          this.gameManager.boostManager.claimBoost(p, boostId);
        }
      }
    }

    // potato transmission by contact (server-side simplified)
    const living = this.gameManager.getLivingPlayers();
    for (const from of living) {
      if (from.potatoes.size === 0) continue;

      // bots: may request transmit based on target; humans need explicit request for now
      for (const to of living) {
        if (to.id === from.id) continue;

        const dx = from.x - to.x;
        const dy = from.y - to.y;

        if (Math.hypot(dx, dy) <= this.transmitDistance) {
          // choose one potato to transmit (first)
          const firstPotatoId = from.potatoes.keys().next().value;
          this.gameManager.potatoManager.tryTransmit(from, firstPotatoId, to.id);
        }
      }
    }
  }

  runBotsAI() {
    const bots = Array.from(this.gameManager.players.values()).filter(p => p.isBot && p.alive);
    const living = this.gameManager.getLivingPlayers();

    for (const b of bots) {
      // simple “intelligent” behavior:
      // - if bonusStored missions pending: sometimes start task
      // - if has potatoes: move toward nearest living player
      // - else move toward a boost
      let tx = b.x;
      let ty = b.y;

      const hasPotato = b.potatoes.size > 0;

      if (!hasPotato) {
        // seek nearest boost
        const boosts = Array.from(this.gameManager.boostManager.getBoosts().values());
        if (boosts.length) {
          let best = boosts[0];
          let bestD = dist(b.x, b.y, best.x, best.y);
          for (const bo of boosts.slice(1)) {
            const d = dist(b.x, b.y, bo.x, bo.y);
            if (d < bestD) { bestD = d; best = bo; }
          }
          tx = best.x; ty = best.y;
        } else {
          // random wander
          tx = Math.random() * 100; ty = Math.random() * 100;
        }
      } else {
        // move toward nearest other player
        let best = null;
        let bestD = Infinity;
        for (const o of living) {
          if (o.id === b.id) continue;
          const d = dist(b.x, b.y, o.x, o.y);
          if (d < bestD) { bestD = d; best = o; }
        }
        if (best) { tx = best.x; ty = best.y; }
      }

      // occasionally accept a task if far from expulsion and not currently on task
      if (!b.currentTask && b.missionsCompleted < 5 && Math.random() < 0.06) {
        this.gameManager.taskManager.tryStartTask(b, { stationId: `station_${1 + (Math.random() * 4 | 0)}` });
      }

      // move step toward target
      const speed = 1.2; // placeholder; boost should be applied later via physics
      const d = Math.max(0.001, Math.hypot(tx - b.x, ty - b.y));
      b.x += ((tx - b.x) / d) * speed;
      b.y += ((ty - b.y) / d) * speed;
    }
  }
}

function dist(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}

module.exports = { CollisionManager };
