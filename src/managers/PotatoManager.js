
'use strict';

class PotatoManager {
  constructor({ gameManager }) {
    this.gameManager = gameManager;

    this.distributionIntervalMs = 10_000;
    this.normalTimerMs = 15_000;

    this.maxBonusStoredMs = 25_000;
    this.distributionAt = Date.now() + this.distributionIntervalMs;

    this.potatoSeq = 1;
  }

  reset() {
    this.distributionAt = Date.now() + this.distributionIntervalMs;
    this.potatoSeq = 1;
  }

  tick() {
    const now = Date.now();
    if (now >= this.distributionAt) {
      this.distributionAt = now + this.distributionIntervalMs;
      this.distributePotatoesIfNeeded();
    }
  }

  distributePotatoesIfNeeded() {
    const living = this.gameManager.getLivingPlayers();
    if (living.length === 0) return;

    const eligible = living.filter(p => p.potatoes.size === 0);
    if (eligible.length === 0) return;

    const target = eligible[Math.floor(Math.random() * eligible.length)];
    const potato = this.createPotatoForPlayer(target);

    // Broadcast
    this.gameManager.uiManager.broadcastEvent('potato_distributed', {
      gameId: this.gameManager.gameId,
      potatoId: potato.id,
      from: null,
      to: target.id,
      timerMsLeft: potato.msLeft(now),
      bonusConsumedStoredMs: potato.bonusConsumedStoredMs
    });
  }

  createPotatoForPlayer(player) {
    const id = `pot_${this.gameManager.gameId}_${this.potatoSeq++}`;
    const now = Date.now();

    const missionBonusMs = Math.min(player.bonusStoredSec * 1000, this.maxBonusStoredMs);
    // consume entire bonus on next reception
    player.bonusStoredSec = 0;

    const totalMs = this.normalTimerMs + missionBonusMs;
    const expiresAt = now + totalMs;

    const potato = {
      id,
      ownerId: player.id,
      createdAt: now,
      expiresAt,
      bonusConsumedStoredMs: missionBonusMs,

      msLeft(t = Date.now()) {
        return Math.max(0, expiresAt - t);
      }
    };

    player.potatoes.set(id, potato);
    return potato;
  }

  tryTransmit(fromPlayer, potatoId, targetPlayerId) {
    if (!fromPlayer.alive) return;
    if (!targetPlayerId || !fromPlayer.potatoes.has(potatoId)) return;

    const target = this.gameManager.players.get(targetPlayerId);
    if (!target || !target.alive) return;

    // Shield rules: "Bouclier bloque les transmissions reçues"
    const now = Date.now();
    if (target.shieldUntil && now < target.shieldUntil) {
      // blocked
      return;
    }

    // Fantôme: prevents transmissions by contact during duration
    if (fromPlayer.ghostUntil && now < fromPlayer.ghostUntil) {
      // as per spec: prevents transmissions by contact during its duration
      return;
    }

    const potato = fromPlayer.potatoes.get(potatoId);
    const msLeft = potato.msLeft(now);

    // remove from sender
    fromPlayer.potatoes.delete(potatoId);

    // keep same time left exactly
    const newExpiresAt = now + msLeft;
    potato.ownerId = target.id;
    potato.expiresAt = newExpiresAt;

    target.potatoes.set(potatoId, potato);

    // Notify
    this.gameManager.uiManager.broadcastEvent('potato_transmitted', {
      gameId: this.gameManager.gameId,
      potatoId,
      from: fromPlayer.id,
      to: target.id,
      timerMsLeft: msLeft
    });
  }
}

module.exports = { PotatoManager };
