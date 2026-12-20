
'use strict';

function frame(event, data) {
  return JSON.stringify({ event, data });
}

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

module.exports = { frame, safeParse };
