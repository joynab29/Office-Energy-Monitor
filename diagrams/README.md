# Diagrams for Office Energy Monitor

This folder is for diagram instructions only. Do not use Mermaid for this project.

## A. High-Level System Diagram

Draw this flow using draw.io, Canva, Figma, PowerPoint, or by hand:

```text
[Simulated Office Devices]
        ↓
[Device Simulator]
        ↓
[Shared In-Memory State]
        ↓
[Node.js Backend API]
        ↓
[Socket.IO Live Updates] → [Web Dashboard] → [User]
        ↓
[Discord Bot] → [Discord User]
```

Important points to label:

- The backend is the single source of truth.
- The dashboard gets live updates through Socket.IO.
- The Discord bot reads the same backend state as the web dashboard.
- There is no database in this MVP.

## B. Hardware/Electrical Schematic

Create a representative Wokwi or Tinkercad circuit for one room only.

One room contains:

- ESP32 or Arduino
- 2 fan indicators
- 3 light indicators
- 5 switches
- Resistors for LEDs
- Optional current sensor concept

### ESP32 Pin Mapping

| Purpose | GPIO |
| --- | --- |
| Light 1 switch | GPIO 13 |
| Light 2 switch | GPIO 12 |
| Light 3 switch | GPIO 14 |
| Fan 1 switch | GPIO 27 |
| Fan 2 switch | GPIO 26 |
| Light 1 LED | GPIO 23 |
| Light 2 LED | GPIO 22 |
| Light 3 LED | GPIO 21 |
| Fan 1 LED/Motor indicator | GPIO 19 |
| Fan 2 LED/Motor indicator | GPIO 18 |

### Electrical Explanation

- Switches simulate real wall switches.
- The ESP32 reads switch states from GPIO pins.
- LEDs represent lights.
- Motor or LED indicators represent fans.
- In a real AC system, relays would control loads.
- Current sensors could measure real power draw.
- This hackathon schematic is conceptual and safe, not real mains wiring.

Do not generate Wokwi project JSON. Do not generate Tinkercad export files.
