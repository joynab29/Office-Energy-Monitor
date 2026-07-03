const socket = io();

const elements = {
  connectionStatus: document.getElementById("connection-status"),
  lastUpdated: document.getElementById("last-updated"),
  totalPower: document.getElementById("total-power"),
  dailyUsage: document.getElementById("daily-usage"),
  activeDevices: document.getElementById("active-devices"),
  activeAlerts: document.getElementById("active-alerts"),
  roomPowerList: document.getElementById("room-power-list"),
  officeLayout: document.getElementById("office-layout"),
  deviceGroups: document.getElementById("device-groups"),
  alertsList: document.getElementById("alerts-list"),
  randomizeBtn: document.getElementById("randomize-btn"),
  forceAlertBtn: document.getElementById("force-alert-btn"),
  resetBtn: document.getElementById("reset-btn")
};

socket.on("connect", () => {
  elements.connectionStatus.textContent = "Connected";
  elements.connectionStatus.classList.add("connected");
});

socket.on("disconnect", () => {
  elements.connectionStatus.textContent = "Disconnected";
  elements.connectionStatus.classList.remove("connected");
});

socket.on("snapshot", renderSnapshot);

elements.randomizeBtn.addEventListener("click", () => postDemoAction("/api/demo/randomize"));
elements.forceAlertBtn.addEventListener("click", () => postDemoAction("/api/demo/force-alert"));
elements.resetBtn.addEventListener("click", () => postDemoAction("/api/demo/reset"));

async function postDemoAction(url) {
  try {
    await fetch(url, { method: "POST" });
  } catch (error) {
    console.error(`Request failed for ${url}`, error);
  }
}

async function toggleDevice(id) {
  try {
    await fetch(`/api/devices/${encodeURIComponent(id)}/toggle`, { method: "POST" });
  } catch (error) {
    console.error(`Could not toggle ${id}`, error);
  }
}

function renderSnapshot(snapshot) {
  elements.totalPower.textContent = `${snapshot.totalPowerWatts}W`;
  elements.dailyUsage.textContent = `${Number(snapshot.estimatedDailyKwh).toFixed(3)} kWh`;
  elements.activeDevices.textContent = snapshot.activeDevices;
  elements.activeAlerts.textContent = snapshot.alerts.length;
  elements.lastUpdated.textContent = `Last updated ${formatDateTime(snapshot.timestamp)}`;

  renderRoomPower(snapshot);
  renderOfficeLayout(snapshot);
  renderDevices(snapshot);
  renderAlerts(snapshot.alerts);
}

function renderRoomPower(snapshot) {
  elements.roomPowerList.innerHTML = snapshot.rooms.map((room) => {
    const power = snapshot.roomPowerWatts[room.id] || 0;
    return `
      <article class="room-power-item">
        <span>${escapeHtml(room.name)}</span>
        <strong>${power}W</strong>
      </article>
    `;
  }).join("");
}

function renderOfficeLayout(snapshot) {
  elements.officeLayout.innerHTML = snapshot.rooms.map((room) => {
    const devices = snapshot.devices.filter((device) => device.roomId === room.id);
    const icons = devices.map((device) => {
      const symbol = device.type === "fan" ? "✣" : "●";
      const statusClass = device.status ? "on" : "off";
      return `
        <div class="device-icon ${device.type} ${statusClass}" title="${escapeHtml(device.name)}">
          <div class="symbol">${symbol}</div>
          <small>${escapeHtml(device.name)}</small>
        </div>
      `;
    }).join("");

    return `
      <article class="layout-room">
        <h3>${escapeHtml(room.name)}</h3>
        <div class="icon-grid">${icons}</div>
      </article>
    `;
  }).join("");
}

function renderDevices(snapshot) {
  elements.deviceGroups.innerHTML = snapshot.rooms.map((room) => {
    const cards = snapshot.devices
      .filter((device) => device.roomId === room.id)
      .map((device) => {
        const stateText = device.status ? "ON" : "OFF";
        const power = device.status ? device.wattage : 0;
        return `
          <article class="device-card ${device.status ? "on" : "off"}">
            <div class="device-title">
              <strong>${escapeHtml(device.name)}</strong>
              <span class="state-badge ${device.status ? "on" : ""}">${stateText}</span>
            </div>
            <div class="device-meta">
              Type: ${escapeHtml(device.type)}<br />
              Current: ${power}W<br />
              Last changed: ${formatDateTime(device.lastChanged)}
            </div>
            <button data-device-id="${escapeHtml(device.id)}">Toggle</button>
          </article>
        `;
      }).join("");

    return `
      <section class="room-device-group">
        <h3>${escapeHtml(room.name)}</h3>
        <div class="device-card-grid">${cards}</div>
      </section>
    `;
  }).join("");

  elements.deviceGroups.querySelectorAll("button[data-device-id]").forEach((button) => {
    button.addEventListener("click", () => toggleDevice(button.dataset.deviceId));
  });
}

function renderAlerts(alerts) {
  if (!alerts.length) {
    elements.alertsList.textContent = "No active alerts.";
    return;
  }

  elements.alertsList.innerHTML = alerts.map((alert) => `
    <article class="alert-item">
      ${escapeHtml(alert.message)}
      <time>${formatDateTime(alert.timestamp)}</time>
    </article>
  `).join("");
}

function formatDateTime(value) {
  if (!value) {
    return "never";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
