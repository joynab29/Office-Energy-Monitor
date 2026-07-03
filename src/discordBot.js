const { Client, GatewayIntentBits } = require("discord.js");
const state = require("./state");

const ROOM_ALIASES = {
  drawing: "drawing",
  "drawing room": "drawing",
  work1: "work1",
  "work room 1": "work1",
  room1: "work1",
  work2: "work2",
  "work room 2": "work2",
  room2: "work2"
};

const postedAlertIds = new Set();
let alertChannel = null;

function startDiscordBot() {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    console.log("Discord bot disabled: DISCORD_TOKEN not found.");
    return null;
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent
    ]
  });

  client.once("ready", async () => {
    console.log(`Discord bot logged in as ${client.user.tag}`);

    if (process.env.DISCORD_ALERT_CHANNEL_ID) {
      try {
        alertChannel = await client.channels.fetch(process.env.DISCORD_ALERT_CHANNEL_ID);
        console.log("Discord alert channel connected.");
      } catch (error) {
        console.warn(`Could not fetch Discord alert channel: ${error.message}`);
      }
    }
  });

  client.on("messageCreate", async (message) => {
    if (message.author.bot || !message.content.startsWith("!")) {
      return;
    }

    const content = message.content.trim();
    const [command, ...args] = content.split(/\s+/);
    const commandName = command.toLowerCase();

    try {
      if (commandName === "!help") {
        await message.reply(formatHelp());
      } else if (commandName === "!status") {
        await message.reply(formatStatus());
      } else if (commandName === "!room") {
        await message.reply(formatRoom(args.join(" ")));
      } else if (commandName === "!usage") {
        await message.reply(formatUsage());
      }
    } catch (error) {
      console.error("Discord command failed:", error);
      await message.reply("Sorry, I could not read the office status right now.");
    }
  });

  client.login(token).catch((error) => {
    console.error(`Discord bot login failed: ${error.message}`);
  });

  return {
    client,
    postNewAlerts
  };
}

function formatHelp() {
  return [
    "Office Energy Monitor commands:",
    "`!status` - current room summary",
    "`!room drawing` - details for Drawing Room",
    "`!room work1` - details for Work Room 1",
    "`!room work2` - details for Work Room 2",
    "`!usage` - power and daily energy usage"
  ].join("\n");
}

function formatStatus() {
  const rooms = state.getRooms();
  const lines = rooms.map((room) => {
    const summary = state.getRoomSummary(room.id);
    if (summary.fansOn === 0 && summary.lightsOn === 0) {
      return `${summary.roomName}: everything is OFF.`;
    }
    return `${summary.roomName}: ${summary.fansOn} fan(s) ON, ${summary.lightsOn} light(s) ON.`;
  });

  return `Here's the office status right now:\n${lines.join("\n")}`;
}

function formatRoom(roomInput) {
  const normalized = roomInput.trim().toLowerCase();
  const roomId = ROOM_ALIASES[normalized];

  if (!roomId) {
    return "Please choose a room: `drawing`, `work1`, or `work2`.";
  }

  const summary = state.getRoomSummary(roomId);
  const deviceLines = summary.devices.map((device) => {
    const status = device.status ? "ON" : "OFF";
    return `- ${device.name} (${device.type}): ${status}, ${device.status ? device.wattage : 0}W`;
  });
  const alertLines = summary.alerts.length
    ? summary.alerts.map((alert) => `- ${alert.message}`)
    : ["No room-specific alerts."];

  return [
    `${summary.roomName}`,
    `${summary.fansOn} fan(s) ON, ${summary.lightsOn} light(s) ON.`,
    `Current room power: ${summary.powerWatts}W`,
    "Devices:",
    ...deviceLines,
    "Alerts:",
    ...alertLines
  ].join("\n");
}

function formatUsage() {
  const snapshot = state.getSnapshot();
  const roomLines = snapshot.rooms.map((room) => {
    return `${room.name}: ${snapshot.roomPowerWatts[room.id]}W`;
  });

  return [
    `Right now the office is using ${snapshot.totalPowerWatts}W. Estimated usage today is ${snapshot.estimatedDailyKwh.toFixed(3)} kWh.`,
    ...roomLines
  ].join("\n");
}

async function postNewAlerts(snapshot) {
  if (!alertChannel || !snapshot || !Array.isArray(snapshot.alerts)) {
    return;
  }

  for (const alert of snapshot.alerts) {
    if (postedAlertIds.has(alert.id)) {
      continue;
    }

    postedAlertIds.add(alert.id);
    try {
      await alertChannel.send(alert.message);
    } catch (error) {
      console.warn(`Could not post Discord alert ${alert.id}: ${error.message}`);
    }
  }
}

module.exports = {
  startDiscordBot,
  formatHelp,
  formatStatus,
  formatRoom,
  formatUsage,
  postNewAlerts
};
