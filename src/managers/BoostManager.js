
'use strict';

class BoostManager {
  constructor({ gameManager }) {
    this.gameManager = gameManager;
    this.maxOnGround = 5;

    this.boostDefs = [
      { type: 'VITESSE', durationMs: 5000, key: 'speed' },
      { type: 'BOUCLIER', durationMs: 3000, key: 'shield' },
      { type: 'FANTOME', durationMs: 4000, key: 'ghost' },
      { type: 'SPRINT', durationMs: 2000, key: 'sprint' }
    ];

    this.boosts = new Map(); // boostId -> {type, expiresAt, x,y}
    this.seq = 1;
    this.nextSpawnAt = Date.now();
    this.spawnIntervalMs = 3000;
  }

  reset() {
    this.boosts.clear();
    this.seq = 1;
    this.nextSpawnAt = Date.now();
  }

  tick() {
    const now = Date.now();

    // despawn expired
    for (const [id, b] of this.boosts.entries()) {
      if (b.expiresAt <= now) this.boosts.delete(id);
    }

    if (this.boosts.size >= this.maxOnGround) return;

    if (now < this.nextSpawnAt) return;
    this.nextSpawnAt = now + this.spawnIntervalMs;

    const def = this.boostDefs[Math.floor(Math.random() * this.boostDefs.length)];
    const id = `boost_${this.gameManager.gameId}_${this.seq++}`;

    const x = Math.random() * 100;
    const y = Math.random() * 100;

    const boost = {
      id,
      type: def.key,
      originalType: def.type,
      durationMs: def.durationMs,
      expiresAt: now + 30_000, // visible for a while if not picked
      x, y
    };

    this.boosts.set(id, boost);
    this.gameManager.uiManager.broadcastEvent('boost_spawned', {
      gameId: this.gameManager.gameId,
      boostId: id,
      type: def.key,
      x, y
    });
  }

  // contact pickup handled in CollisionManager
  getBoosts() {
    return this.boosts;
  }

  claimBoost(player, boostId) {
    if (!player.alive) return;
    const b = this.boosts.get(boostId);
    if (!b) return;

    const now = Date.now();
    this.boosts.delete(boostId);

    const end = now + b.durationMs;
    player.activeBoosts.set(boostId, { type: b.type, endsAt: end });

    if (b.type === 'shield') player.shieldUntil = end;
    if (b.type === 'ghost') player.ghostUntil = end;

    this.gameManager.uiManager.broadcastEvent('boost_picked', {
      gameId: this.gameManager.gameId,
      playerId: player.id,
      boostId,
      type: b.type
    });
  }

  // apply boost timeouts
  applyExpired(player) {
    const now = Date.now();
    for (const [boostId, buff] of player.activeBoosts.entries()) {
      if (buff.endsAt <= now) {
        player.activeBoosts.delete(boostId);
      }
    }
    if (player.shieldUntil && now >= player.shieldUntil) player.shieldUntil = 0;
    if (player.ghostUntil && now >= player.ghostUntil) player.ghostUntil = 0;
  }
}

module.exports = { BoostManager };
