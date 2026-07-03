# Office Energy Monitor

Office Energy Monitor is a one-day hackathon MVP for tracking simulated electrical devices in a small office. It shows live device state on a web dashboard and lets a Discord bot answer the same questions from the same backend state.

## Problem Summary

Offices often leave fans and lights running after work hours. This project simulates a lightweight monitoring system that tracks room-level power usage, live device status, and alerts for wasteful situations.

## Updated v1.2 Device Count

This implementation follows the updated v1.2 office setup: 2 fans and 3 lights per room, giving 15 devices total.

If any older statement mentions 18 devices, this project treats that as a typo.

## Features

- Live web dashboard using plain HTML, CSS, and JavaScript.
- Express REST API for status, snapshots, toggles, and demo actions.
- Socket.IO live updates without browser refresh.
- Shared in-memory state used by both the dashboard and Discord bot.
- 15 simulated devices across 3 rooms.
- Automatic simulator toggles one random device every 5 seconds.
- Estimated daily energy usage using power integration.
- Alerts for after-office-hours usage and all-room devices left on.
- Optional Discord bot with human-readable commands.
- Optional proactive Discord alert posting.

## Tech Stack

- Node.js
- Express
- Socket.IO
- discord.js v14
- dotenv
- Plain HTML/CSS/JavaScript
- No database
- No React
- No TypeScript

## Architecture

The backend owns the only source of truth in `src/state.js`. The simulator, REST API, Socket.IO dashboard, and Discord bot all read or update that same in-memory state.

Flow:

```text
Simulator -> Shared State -> Express API -> Socket.IO -> Web Dashboard
                         -> Discord Bot
```

Because there is no database, state resets when the server restarts.

## Device Setup

Rooms:

- Drawing Room
- Work Room 1
- Work Room 2

Each room has:

- 2 fans at 60W each
- 3 lights at 15W each

Maximum possible live power:

- 6 fans x 60W = 360W
- 9 lights x 15W = 135W
- Total maximum = 495W

All displayed usage is calculated from the simulated device state.

## Setup

```bash
cd office-energy-monitor
npm install
```

Create a `.env` only if you want to change the port or enable Discord:

```bash
cp .env.example .env
```

## Environment Variables

```text
PORT=3000
DISCORD_TOKEN=
DISCORD_ALERT_CHANNEL_ID=
```

- `PORT`: server port, defaults to `3000`.
- `DISCORD_TOKEN`: optional Discord bot token.
- `DISCORD_ALERT_CHANNEL_ID`: optional channel ID for proactive alert messages.

Do not commit real secrets.

## How to Run

```bash
npm start
```

or:

```bash
npm run dev
```

Open the dashboard:

```text
http://localhost:3000
```

If `DISCORD_TOKEN` is not set, the server still starts and prints:

```text
Discord bot disabled: DISCORD_TOKEN not found.
```

## Discord Bot Setup

1. Create a Discord application in the Discord Developer Portal.
2. Create a bot for the application.
3. Enable the Message Content Intent for the bot.
4. Copy the bot token into `.env` as `DISCORD_TOKEN`.
5. Invite the bot to your server with message read/send permissions.
6. Optional: copy a channel ID into `DISCORD_ALERT_CHANNEL_ID` for alert posts.
7. Restart the Node.js server.

## Bot Commands

- `!help` - show available commands.
- `!status` - summarize all rooms.
- `!room drawing` - show Drawing Room details.
- `!room work1` - show Work Room 1 details.
- `!room work2` - show Work Room 2 details.
- `!usage` - show total and room-wise power usage.

Room aliases:

- Drawing Room: `drawing`, `drawing room`
- Work Room 1: `work1`, `work room 1`, `room1`
- Work Room 2: `work2`, `work room 2`, `room2`

## API Endpoints

- `GET /health`
- `GET /api/status`
- `GET /api/snapshot`
- `POST /api/devices/:id/toggle`
- `POST /api/demo/randomize`
- `POST /api/demo/force-alert`
- `POST /api/demo/reset`

The snapshot response includes:

- All devices
- Total current power in watts
- Room-wise power in watts
- Active device count
- Estimated daily energy usage in kWh
- Active alerts
- Server timestamp

## Demo Script for Presentation

1. Start the server with `npm start`.
2. Open `http://localhost:3000`.
3. Point out the 3-room office layout and 15 total devices.
4. Wait a few seconds to show automatic live updates.
5. Toggle a device from the dashboard and show instant UI refresh.
6. Click `Randomize devices` to create a new scenario.
7. Click `Force alert` to turn all Work Room 2 devices on for more than 2 hours.
8. Show the active alert panel.
9. If Discord is enabled, run `!status`, `!room work2`, and `!usage`.
10. Click `Reset simulation` to return to all devices off.

## Folder Structure

```text
office-energy-monitor/
  package.json
  server.js
  .env.example
  .gitignore
  README.md
  src/
    state.js
    simulator.js
    alerts.js
    discordBot.js
  public/
    index.html
    style.css
    app.js
  diagrams/
    README.md
```

## Future Improvements

- Persist energy history in a database.
- Add authentication for admin controls.
- Add per-device charts.
- Add real sensor integration through ESP32 or Arduino.
- Add configurable office hours.
- Add weekly and monthly reports.
