'use strict';
// Runs in its own process, started by server.js, so drawing the pictures never blocks a visitor.
const art = require('./turkey');
process.on('message', (m) => {
  try { art.prewarm(m.total, m.secret); } catch (e) { console.error('prewarm failed:', e.message); }
  process.exit(0);
});
