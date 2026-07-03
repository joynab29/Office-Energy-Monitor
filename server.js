require("dotenv").config();

const path = require("path");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const state = require("./src/state");
const { startSimulator } = require("./src/simulator");
const { startDiscordBot } = require("./src/discordBot");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function sendSnapshot(ioInstance, discordBot) {
  const snapshot = state.getSnapshot();
  ioInstance.emit("snapshot", snapshot);
  if (discordBot && typeof discordBot.postNewAlerts === "function") {
    discordBot.postNewAlerts(snapshot);
  }
  return snapshot;
}

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "Office Energy Monitor",
    timestamp: new Date().toISOString()
  });
});

app.get("/api/status", (req, res) => {
  const snapshot = state.getSnapshot();
  res.json({
    totalPowerWatts: snapshot.totalPowerWatts,
    activeDevices: snapshot.activeDevices,
    activeAlerts: snapshot.alerts.length,
    estimatedDailyKwh: snapshot.estimatedDailyKwh,
    timestamp: snapshot.timestamp
  });
});

app.get("/api/snapshot", (req, res) => {
  res.json(state.getSnapshot());
});

let discordBot = null;

app.post("/api/devices/:id/toggle", (req, res) => {
  try {
    const device = state.toggleDevice(req.params.id);
    const snapshot = sendSnapshot(io, discordBot);
    res.json({ device, snapshot });
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
});

app.post("/api/demo/randomize", (req, res) => {
  state.randomizeDevices();
  const snapshot = sendSnapshot(io, discordBot);
  res.json(snapshot);
});

app.post("/api/demo/force-alert", (req, res) => {
  state.forceAlertScenario();
  const snapshot = sendSnapshot(io, discordBot);
  res.json(snapshot);
});

app.post("/api/demo/reset", (req, res) => {
  state.resetDevices();
  const snapshot = sendSnapshot(io, discordBot);
  res.json(snapshot);
});

io.on("connection", (socket) => {
  socket.emit("snapshot", state.getSnapshot());
});

discordBot = startDiscordBot();

startSimulator(io, (snapshot) => {
  if (discordBot && typeof discordBot.postNewAlerts === "function") {
    discordBot.postNewAlerts(snapshot);
  }
});

server.listen(PORT, () => {
  console.log(`Office Energy Monitor running at http://localhost:${PORT}`);
});
