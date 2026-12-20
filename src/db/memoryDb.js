
'use strict';

function createMemoryDB() {
  const state = {
    users: new Map(), // userId -> user
    games: [] // history of games
  };

  return {
    async upsertUser(user) {
      const prev = state.users.get(user.id);
      state.users.set(user.id, { ...(prev || {}), ...user });
      return state.users.get(user.id);
    },
    async getUser(id) {
      return state.users.get(id) || null;
    },
    async listUsers() {
      return Array.from(state.users.values());
    },
    async saveGameResult(result) {
      state.games.push(result);
      return result;
    },
    async listGames(limit = 50) {
      const slice = state.games.slice(-limit);
      return slice;
    }
  };
}

module.exports = { createMemoryDB };
