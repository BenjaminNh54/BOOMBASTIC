
'use strict';

// NOTE: ToujoursData FREE: tu auras besoin d'une lib DB côté runtime.
// Ici je fournis une implémentation "interface" + un stub simple.
// Quand tu me confirmes la tech DB exacte (Postgres/MySQL/SQLite) sur AlwaysData,
// je branche la lib et je génère le SQL + migrations.

const config = require('../shared/config');
const { createMemoryDB } = require('./memoryDb');
const { createAlwaysDataStubDB } = require('./alwaysdata_stub_db');

async function createDB() {
  if (config.DB_TYPE === 'alwaysdata_free') {
    return createAlwaysDataStubDB();
  }
  return createMemoryDB();
}

module.exports = { createDB };
