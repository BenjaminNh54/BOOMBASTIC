
'use strict';

const { frame } = require('../shared/protocol');

const { PotatoManager } = require('../managers/PotatoManager');
const { ExplosionManager } = require('../managers/ExplosionManager');
const { TaskManager } = require('../managers/TaskManager');
const { BoostManager } = require('../managers/BoostManager');
const { ArenaManager } = require('../managers/ArenaManager');
const { CollisionManager } = require('../managers/CollisionManager');
const { UIManager } = require('../managers/UIManager');

class GameManager {
  constructor({
    tickMs,
    playerCountTarget,
    lobbyDurationMs,
    botsEnabled,
    db
  }) {
    this.tickMs = tickMs;
    this.playerCountTarget = playerCountTarget;
    this.lobbyDurationMs = lobbyDurationMs;
    this.botsEnabled = botsEnabled;
    this.db = db;

    this.state = 'lobby'; // lobby | running | ended
    this.lobbyStartedAt = Date.now();

    this.players = new Map(); // id -> player
    this.loopHandle = null;

    this.gameId = `g_${Math.random().toString(16).slice(2)}`;

    this.potatoManager = new PotatoManager({ gameManager: this });
    this.explosionManager = new ExplosionManager({ gameManager: this });
    this.taskManager = new TaskManager({ gameManager: this });
    this.boostManager = new BoostManager({ gameManager: this });
    this.arenaManager = new ArenaManager({ gameManager: this });
    this.collisionManager = new CollisionManager({ gameManager: this });
    this.uiManager = new UIManager({ gameManager: this });

    // bot placeholders
    this.bots = new Map(); // id -> botPlayer
  }

  startLoop() {
    if (this.loopHandle) return;
    this.loopHandle = setInterval(() => this.tick(), this.tickMs);
  }

  countHumanPlayers() {
    let c = 0;
    for (const p of this.players.values()) if (!p.isBot && p.ws) c++;
    return c;
  }

  getLobbyStateSnapshot() {
    return {
      state: this.state,
      lobbyRemainingMs: Math.max(0, this.lobbyDurationMs - (Date.now() - this.lobbyStartedAt)),
      connectedPlayers: this.countHumanPlayers(),
      totalPlayers: this.players.size,
      targetPlayers: this.playerCountTarget
    };
  }

  tick() {
    if (this.state === 'lobby') {
      if (!this.loopHandle) this.startLoop();

      const elapsed = Date.now() - this.lobbyStartedAt;
      if (elapsed >= this.lobbyDurationMs) {
        if (this.botsEnabled) this.ensureBots(this.playerCountTarget);
        this.startGame();
      }
      this.broadcastLobbyStatus();
      return;
    }

    if (this.state !== 'running') return;

    this.arenaManager.tick();
    this.boostManager.tick();
    this.taskManager.tick();
    this.potatoManager.tick();
    this.collisionManager.tick();
    this.explosionManager.tick();

    const living = this.getLivingPlayers();
    if (living.length <= 1) this.endGame(living[0] || null);

    this.uiManager.broadcastHUD();
  }

  broadcastLobbyStatus() {
    const snap = this.getLobbyStateSnapshot();
    for (const p of this.players.values()) {
      if (p.ws) p.ws.send(frame('lobby_status', snap));
    }
  }

  broadcastToAll(event, data) {
    const payload = frame(event, data);
    for (const p of this.players.values()) if (p.ws) p.ws.send(payload);
  }

  createOrGetPlayer({ userId, userName, isBot, ws }) {
    const existing = this.players.get(userId);
    if (existing) return existing;

    const player = {
      id: userId,
      userName,
      isBot: !!isBot,
      ws: ws || null,

      alive: true,
      spectator: false,

      x: Math.random() * 100,
      y: Math.random() * 100,
      inputX: 0,
      inputY: 0,

      potatoes: new Map(), // potatoId -> potatoRef

      bonusStoredSec: 0,
      missionsCompleted: 0,
      currentTask: null,

      activeBoosts: new Map(), // boostId -> {type, endsAt}
      shieldUntil: 0,
      ghostUntil: 0
    };

    this.players.set(player.id, player);
    return player;
  }

  handleLobbyReady(player) {
    player.ready = true;
  }

  handleDisconnect(player) {
    player.alive = false;
    player.spectator = true;
    if (player.ws) {
      try { player.ws.close(); } catch {}
      player.ws = null;
    }
  }

  ensureBots(targetCount) {
    const missing = targetCount - this.players.size;
    if (missing <= 0) return;

    for (let i = 0; i < missing; i++) {
      const botId = `bot_${Date.now()}_${i}`;
      const botName = `Bot_${Math.random().toString(16).slice(2, 6)}`;

      const bot = this.createOrGetPlayer({ userId: botId, userName: botName, isBot: true, ws: null });
      bot.ai = { mode: 'seek' };
      this.bots.set(botId, bot);
    }
  }

  startGame() {
    this.state = 'running';
    this.gameId = `g_${Math.random().toString(16).slice(2)}`;
    this.lobbyStartedAt = Date.now();

    for (const p of this.players.values()) {
      p.alive = true;
      p.spectator = false;

      p.potatoes.clear();
      p.bonusStoredSec = 0;
      p.missionsCompleted = 0;
      p.currentTask = null;

      p.activeBoosts.clear();
      p.shieldUntil = 0;
      p.ghostUntil = 0;

      p.inputX = 0;
      p.inputY = 0;

      p.x = Math.random() * 100;
      p.y = Math.random() * 100;
    }

    this.arenaManager.reset();
    this.boostManager.reset();
    this.taskManager.reset();
    this.potatoManager.reset();
    this.explosionManager.reset();

    const snapshot = { gameId: this.gameId, targetPlayers: this.playerCountTarget };

    for (const p of this.players.values()) {
      if (p.ws) p.ws.send(frame('game_start', snapshot));
    }

    this.startLoop();
  }

  getLivingPlayers() {
    return Array.from(this.players.values()).filter(p => p.alive);
  }

  async endGame(winner) {
    if (this.state !== 'running') return;
    this.state = 'ended';

    const result = this.buildGameResult(winner);

    if (this.db) {
      try {
        await this.db.saveGameResult(result);
      } catch (e) {
        console.warn('[DB] saveGameResult failed:', e && e.message ? e.message : e);
      }
    }

    this.broadcastToAll('game_end', result);

    // persist user accounts (simple counters)
    if (this.db) {
      for (const p of this.players.values()) {
        if (!p.isBot) {
          try {
            const update = this.buildUserUpdateFromResult(p, result);
            if (update) await this.db.upsertUser(update);
          } catch {}
        }
      }
    }

    setTimeout(() => this.resetToLobby(), 5000);
  }

  buildGameResult(winner) {
    const players = Array.from(this.players.values()).map(p => ({
      id: p.id,
      userName: p.userName,
      isBot: p.isBot,
      alive: p.alive,
      missionsCompleted: p.missionsCompleted
    }));

    return {
      gameId: this.gameId,
      endedAt: Date.now(),
      winner: winner ? { id: winner.id, userName: winner.userName, isBot: winner.isBot } : null,
      players
    };
  }

  buildUserUpdateFromResult(player, result) {
    if (player.isBot) return null;

    const winnerId = result.winner ? result.winner.id : null;
    const win = winnerId && winnerId === player.id;

    return {
      id: player.id,
      userName: player.userName,
      updatedAt: Date.now(),
      // counters
      totalGames: 1,
      wins: win ? 1 : 0,
      totalMissionsCompleted: player.missionsCompleted,
      lastGameId: result.gameId,
      lastWin: !!win
    };
  }

  resetToLobby() {
    this.state = 'lobby';
    this.lobbyStartedAt = Date.now();

    // Keep connected players, but remove disconnected ws by Lobby handler.
    // Reset bot map
    this.bots.clear();

    // Reset per-player “round” state
    for (const p of this.players.values()) {
      p.alive = true;
      p.spectator = false;
      p.potatoes.clear();
      p.bonusStoredSec = 0;
      p.missionsCompleted = 0;
      p.currentTask = null;

      p.activeBoosts.clear();
      p.shieldUntil = 0;
      p.ghostUntil = 0;
      p.x = Math.random() * 100;
      p.y = Math.random() * 100;
    }

    this.arenaManager.reset();
    this.boostManager.reset();
    this.taskManager.reset();
    this.potatoManager.reset();
    this.explosionManager.reset();
  }

  // WS hooks
  handleTaskAccept(player, { stationId } = {}) {
    // spec: "task_accept" joins a station and starts mini game
    // Here we start instantly. Client then calls mission_action.
    this.taskManager.tryStartTask(player, { stationId });
  }

  handleTaskAction(player, data) {
    this.taskManager.handleTaskAction(player, data);
  }

  handleTransmitRequest(player, { potatoId, targetPlayerId } = {}) {
    this.potatoManager.tryTransmit(player, potatoId, targetPlayerId);
  }

  handleArenaInput(player, { x, y } = {}) {
    // Simplified client-side authority (acceptable for prototype).
    if (!player.alive) return;
    if (typeof x === 'number') player.x = x;
    if (typeof y === 'number') player.y = y;
  }
}

module.exports = { GameManager };
