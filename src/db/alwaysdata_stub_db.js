
'use strict';

// Stub AlwaysData FREE: pour que tu puisses démarrer tout de suite en free.
// Quand tu me confirmes le moteur (souvent Postgres), je remplace par une vraie implémentation.

function createAlwaysDataStubDB() {
  console.warn('[DB] DB AlwaysData FREE non configurée: utilisation d’un stockage en mémoire (stub).');
  const { createMemoryDB } = require('./memoryDb');
  return createMemoryDB();
}

module.exports = { createAlwaysDataStubDB };
