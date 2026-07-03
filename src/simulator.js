const state = require("./state");

const SIMULATION_INTERVAL_MS = 5000;

function startSimulator(io, onSnapshot) {
  let previousTick = Date.now();

  const emitSnapshot = () => {
    const snapshot = state.getSnapshot();
    io.emit("snapshot", snapshot);
    if (typeof onSnapshot === "function") {
      onSnapshot(snapshot);
    }
  };

  const timer = setInterval(() => {
    const now = Date.now();
    const elapsedHours = (now - previousTick) / (1000 * 60 * 60);
    previousTick = now;

    state.addEnergyUsage(state.calculateTotalPower() * elapsedHours / 1000, new Date(now));

    const devices = state.getDevices();
    const randomDevice = devices[Math.floor(Math.random() * devices.length)];
    if (randomDevice) {
      state.toggleDevice(randomDevice.id);
    }

    emitSnapshot();
  }, SIMULATION_INTERVAL_MS);

  return {
    stop() {
      clearInterval(timer);
    },
    emitSnapshot
  };
}

module.exports = {
  startSimulator,
  SIMULATION_INTERVAL_MS
};
