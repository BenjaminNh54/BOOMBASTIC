
'use strict';

module.exports = {
  // Transport
  PORT: process.env.PORT ? Number(process.env.PORT) : 8080,
  TICK_MS: process.env.TICK_MS ? Number(process.env.TICK_MS) : 50, // 20 ticks/s

  // Match
  PLAYER_COUNT: process.env.PLAYER_COUNT ? Number(process.env.PLAYER_COUNT) : 12,
  LOBBY_DURATION_MS: process.env.LOBBY_DURATION_MS ? Number(process.env.LOBBY_DURATION_MS) : 10_000,

  // Bots
  BOTS_ENABLED: (process.env.BOTS_ENABLED || 'true') === 'true',

  // DB / AlwaysData
  DB_ENABLED: (process.env.DB_ENABLED || 'false') === 'true',
  DB_TYPE: process.env.DB_TYPE || 'alwaysdata_free',

  // AlwaysData FREE (à adapter si ton fournisseur impose d’autres noms)
  AD_DB_HOST: process.env.AD_DB_HOST || 'localhost',
  AD_DB_PORT: process.env.AD_DB_PORT ? Number(process.env.AD_DB_PORT) : 5432,
  AD_DB_USER: process.env.AD_DB_USER || 'postgres',
  AD_DB_PASSWORD: process.env.AD_DB_PASSWORD || '',
  AD_DB_NAME: process.env.AD_DB_NAME || 'boombastic',

  // Optional tuning
  MAX_BOOSTS_ON_GROUND: 5
};
