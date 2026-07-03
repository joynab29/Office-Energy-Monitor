const { buildAlerts } = require("./alerts");

const ROOMS = [
  { id: "drawing", name: "Drawing Room" },
  { id: "work1", name: "Work Room 1" },
  { id: "work2", name: "Work Room 2" }
];

const WATTAGE = {
  fan: 60,
  light: 15
};

let dailyKwh = 0;
let dailyKwhDate = getLocalDateKey(new Date());

function nowIso() {
  return new Date().toISOString();
}

function getLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createDevice(room, type, number) {
  return {
    id: `${room.id}-${type}-${number}`,
    roomId: room.id,
    roomName: room.name,
    type,
    name: `${type === "fan" ? "Fan" : "Light"} ${number}`,
    status: false,
    wattage: WATTAGE[type],
    lastChanged: nowIso(),
    onSince: null
  };
}

function createInitialDevices() {
  return ROOMS.flatMap((room) => [
    createDevice(room, "fan", 1),
    createDevice(room, "fan", 2),
    createDevice(room, "light", 1),
    createDevice(room, "light", 2),
    createDevice(room, "light", 3)
  ]);
}

const devices = createInitialDevices();

function cloneDevice(device) {
  return { ...device };
}

function getRooms() {
  return ROOMS.map((room) => ({ ...room }));
}

function getDevices() {
  return devices.map(cloneDevice);
}

function findDevice(id) {
  return devices.find((device) => device.id === id);
}

function setDeviceStatus(device, status, changedAt = new Date()) {
  const iso = changedAt.toISOString();
  device.status = status;
  device.lastChanged = iso;
  device.onSince = status ? iso : null;
}

function toggleDevice(id) {
  const device = findDevice(id);
  if (!device) {
    const error = new Error(`Device not found: ${id}`);
    error.statusCode = 404;
    throw error;
  }

  setDeviceStatus(device, !device.status);
  return cloneDevice(device);
}

function randomizeDevices() {
  const changedAt = new Date();
  devices.forEach((device) => {
    const nextStatus = Math.random() >= 0.5;
    setDeviceStatus(device, nextStatus, changedAt);
  });
  return getSnapshot();
}

function forceAlertScenario() {
  const changedAt = new Date(Date.now() - 2.25 * 60 * 60 * 1000);
  devices
    .filter((device) => device.roomId === "work2")
    .forEach((device) => {
      device.status = true;
      device.lastChanged = new Date().toISOString();
      device.onSince = changedAt.toISOString();
    });

  return getSnapshot();
}

function resetDevices() {
  const changedAt = new Date();
  devices.forEach((device) => setDeviceStatus(device, false, changedAt));
  dailyKwh = 0;
  dailyKwhDate = getLocalDateKey(changedAt);
  return getSnapshot();
}

function calculateTotalPower() {
  return devices.reduce((total, device) => total + (device.status ? device.wattage : 0), 0);
}

function calculateRoomPower() {
  return ROOMS.reduce((summary, room) => {
    summary[room.id] = devices
      .filter((device) => device.roomId === room.id)
      .reduce((total, device) => total + (device.status ? device.wattage : 0), 0);
    return summary;
  }, {});
}

function calculateDailyKwh() {
  resetDailyKwhIfNeeded();
  return Number(dailyKwh.toFixed(3));
}

function addEnergyUsage(kwhToAdd, at = new Date()) {
  resetDailyKwhIfNeeded(at);
  dailyKwh += Math.max(0, kwhToAdd);
}

function resetDailyKwhIfNeeded(at = new Date()) {
  const currentDate = getLocalDateKey(at);
  if (currentDate !== dailyKwhDate) {
    dailyKwh = 0;
    dailyKwhDate = currentDate;
  }
}

function getRoomSummary(roomId) {
  const room = ROOMS.find((item) => item.id === roomId);
  if (!room) {
    return null;
  }

  const roomDevices = devices.filter((device) => device.roomId === roomId);
  const fansOn = roomDevices.filter((device) => device.type === "fan" && device.status).length;
  const lightsOn = roomDevices.filter((device) => device.type === "light" && device.status).length;
  const powerWatts = roomDevices.reduce((total, device) => total + (device.status ? device.wattage : 0), 0);
  const alerts = buildAlerts(devices).filter((alert) => alert.roomId === roomId);

  return {
    roomId: room.id,
    roomName: room.name,
    fansOn,
    lightsOn,
    powerWatts,
    devices: roomDevices.map(cloneDevice),
    alerts
  };
}

function getSnapshot() {
  resetDailyKwhIfNeeded();
  const currentDevices = getDevices();
  const alerts = buildAlerts(currentDevices);

  return {
    devices: currentDevices,
    rooms: getRooms(),
    totalPowerWatts: calculateTotalPower(),
    roomPowerWatts: calculateRoomPower(),
    activeDevices: devices.filter((device) => device.status).length,
    estimatedDailyKwh: calculateDailyKwh(),
    alerts,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  getRooms,
  getDevices,
  getSnapshot,
  toggleDevice,
  randomizeDevices,
  forceAlertScenario,
  resetDevices,
  getRoomSummary,
  calculateTotalPower,
  calculateRoomPower,
  calculateDailyKwh,
  addEnergyUsage,
  resetDailyKwhIfNeeded
};
