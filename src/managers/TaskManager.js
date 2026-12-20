
'use strict';

class TaskManager {
  constructor({ gameManager }) {
    this.gameManager = gameManager;

    this.maxMissionsToWin = 5;
    this.taskStationCount = 4; // placeholder
    this.taskTypes = [
      { id: 'reconnect', name: 'Rebrancher les câbles', rewardSec: 3 },
      { id: 'secret_code', name: 'Code secret', rewardSec: 4 },
      { id: 'repair_pipes', name: 'Réparer les tuyaux', rewardSec: 5 },
      { id: 'quick_math', name: 'Calcul rapide', rewardSec: 3 }
    ];

    this.currentMiniGameDurationMs = 2500; // placeholder
  }

  reset() {}

  tick() {
    // handle mission timeouts / completion (placeholder)
  }

  tryStartTask(player, { stationId }) {
    if (!player.alive) return;
    if (player.currentTask) return;

    // If player completed 5 missions, they must go to expulsion point.
    if (player.missionsCompleted >= this.maxMissionsToWin) {
      // allow "finish mission" via special action:
      player.currentTask = {
        type: 'expulsion',
        stationId: stationId || 'expulsion_point',
        startedAt: Date.now()
      };
      return;
    }

    const station = stationId || 'station_1';
    const taskType = this.taskTypes[Math.floor(Math.random() * this.taskTypes.length)];

    player.currentTask = {
      type: taskType.id,
      stationId: station,
      rewardSec: taskType.rewardSec,
      startedAt: Date.now(),
      durationMs: this.currentMiniGameDurationMs,
      passed: false
    };

    this.gameManager.uiManager.broadcastEvent('task_started', {
      gameId: this.gameManager.gameId,
      playerId: player.id,
      stationId: station,
      taskType: taskType.id,
      rewardSec: taskType.rewardSec
    });
  }

  handleTaskAction(player, { actionData } = {}) {
    if (!player.currentTask || !player.alive) return;

    // Placeholder: success if actionData.ok === true, else fail.
    // In real game, you'd validate mini-game input.
    const ok = !!actionData?.ok;

    if (ok) {
      const rewardSec = player.currentTask.rewardSec || 0;

      // Bonuses stack with cap +25 seconds
      const capSec = 25;
      const before = player.bonusStoredSec;
      player.bonusStoredSec = Math.min(capSec, before + rewardSec);
      player.missionsCompleted += 1;

      this.gameManager.uiManager.broadcastEvent('task_completed', {
        gameId: this.gameManager.gameId,
        playerId: player.id,
        stationId: player.currentTask.stationId,
        rewardSec,
        bonusStoredSec: player.bonusStoredSec,
        missionsCompleted: player.missionsCompleted
      });
    } else {
      // fail just ends task
      this.gameManager.uiManager.broadcastEvent('task_failed', {
        gameId: this.gameManager.gameId,
        playerId: player.id
      });
    }

    player.currentTask = null;
  }
}

module.exports = { TaskManager };
