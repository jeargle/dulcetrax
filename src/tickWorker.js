// The timer behind loopPlayer.js. Send it an interval in milliseconds and it
// sends a message back that often, until it is terminated.
self.onmessage = ({ data: intervalMs }) => {
  setInterval(() => self.postMessage(null), intervalMs);
};
