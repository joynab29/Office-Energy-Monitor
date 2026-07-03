const OFFICE_START_HOUR = 9;
const OFFICE_END_HOUR = 17;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function pluralize(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function getAlertTimestamp() {
  return new Date().toISOString();
}

function isOutsideOfficeHours(date = new Date()) {
  const hour = date.getHours();
  return hour < OFFICE_START_HOUR || hour >= OFFICE_END_HOUR;
}

function buildAfterHoursAlerts(devices, now = new Date()) {
  if (!isOutsideOfficeHours(now)) {
    return [];
  }

  const activeByRoom = devices
    .filter((device) => device.status)
    .reduce((rooms, device) => {
      if (!rooms[device.roomId]) {
        rooms[device.roomId] = {
          roomId: device.roomId,
          roomName: device.roomName,
          fans: 0,
          lights: 0
        };
      }

      if (device.type === "fan") {
        rooms[device.roomId].fans += 1;
      } else {
        rooms[device.roomId].lights += 1;
      }

      return rooms;
    }, {});

  return Object.values(activeByRoom).map((room) => {
    const parts = [];
    if (room.fans > 0) {
      parts.push(pluralize(room.fans, "fan"));
    }
    if (room.lights > 0) {
      parts.push(pluralize(room.lights, "light"));
    }

    return {
      id: `after-hours-${room.roomId}`,
      type: "after-hours",
      roomId: room.roomId,
      roomName: room.roomName,
      message: `⚠️ ${room.roomName} still has ${parts.join(" and ")} ON after office hours.`,
      timestamp: getAlertTimestamp()
    };
  });
}

function buildRoomAllOnAlerts(devices, now = new Date()) {
  const devicesByRoom = devices.reduce((rooms, device) => {
    if (!rooms[device.roomId]) {
      rooms[device.roomId] = [];
    }
    rooms[device.roomId].push(device);
    return rooms;
  }, {});

  return Object.entries(devicesByRoom)
    .filter(([, roomDevices]) => roomDevices.length === 5)
    .filter(([, roomDevices]) => roomDevices.every((device) => device.status && device.onSince))
    .filter(([, roomDevices]) => {
      const oldestOnSince = Math.min(...roomDevices.map((device) => new Date(device.onSince).getTime()));
      return now.getTime() - oldestOnSince > TWO_HOURS_MS;
    })
    .map(([roomId, roomDevices]) => {
      const roomName = roomDevices[0].roomName;
      return {
        id: `room-all-on-${roomId}`,
        type: "room-all-on",
        roomId,
        roomName,
        message: `⚠️ ${roomName} has all 5 devices ON for more than 2 hours.`,
        timestamp: getAlertTimestamp()
      };
    });
}

function buildAlerts(devices, now = new Date()) {
  return [
    ...buildAfterHoursAlerts(devices, now),
    ...buildRoomAllOnAlerts(devices, now)
  ];
}

module.exports = {
  buildAlerts,
  isOutsideOfficeHours
};
