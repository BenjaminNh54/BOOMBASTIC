
'use strict';

class ArenaManager {
  constructor({ gameManager }) {
    this.gameManager = gameManager;
    this.t = 0;
  }

  reset() {
    this.t = 0;
  }

  tick() {
    this.t += this.gameManager.tickMs;
    // TODO: obstacles dynamiques + danger zones (placeholder)
  }
}

module.exports = { ArenaManager };
