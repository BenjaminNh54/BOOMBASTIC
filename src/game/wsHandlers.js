
'use strict';

const { frame } = require('../shared/protocol');

// Client -> Server événements
// - "lobby_ready" { ready: true }
// - "task_accept" { stationId }
// - "mission_action" { stationId, actionData }  (mini-jeu)
// - "potato_transmit" { potatoId, targetPlayerId }
// - "boost_claim" { boostId } (optionnel côté serveur: contact gère)
// - "arena_control" { x, y } // si tu fais une simu client-side

function attachClientHandlers(gameManager, ws, player, msg) {
  switch (msg.event) {
    case 'lobby_ready':
      gameManager.handleLobbyReady(player);
      ws.send(frame('ack', { event: 'lobby_ready' }));
      return;

    case 'task_accept':
      gameManager.handleTaskAccept(player, msg.data);
      return;

    case 'mission_action':
      gameManager.handleTaskAction(player, msg.data);
      return;

    case 'potato_transmit':
      gameManager.handleTransmitRequest(player, msg.data);
      return;

    case 'arena_control':
      gameManager.handleArenaInput(player, msg.data);
      return;

    default:
      ws.send(frame('error', { message: 'Unknown event', received: msg.event }));
  }
}

module.exports = { attachClientHandlers };
