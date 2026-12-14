# Záhradný denník

A small Slovak-language Expo app for keeping a shared, on-device record of houseplants and gardens. Add plants, track watering, and leave notes about their progress. Requirements and architecture are documented in [SPEC.md](SPEC.md) and [DESIGN.md](DESIGN.md).

**Author:** Michal Liptak

## Features

- Create gardens and add plants with a name, species, location, and watering interval.
- See which plants are due for watering and record each watering.
- Keep dated care and growth notes for each plant.
- See garden members and share an invite code or QR deep link.
- Persist garden data on the device with AsyncStorage.
- Start with sample gardens to explore the app.

The interface is in Slovak. Invites currently work only for garden data available on the same device; there is no shared backend.

## Tech stack

- React Native 0.81 and Expo SDK 54
- React 19 and TypeScript
- AsyncStorage for local persistence
- `react-native-qrcode-svg` for invite QR codes

## Running the app

Requirements: Node.js 20 LTS or later and Expo Go on an iOS or Android phone.

```bash
npm ci
npx expo start
```

Scan the Expo QR code with Expo Go. The development computer and phone should be on the same network, or use Expo's tunnel option if the network blocks local connections.

## Running the app without a PC (published version)

There is **no published standalone app or Expo update yet**. Running the current source requires a computer to start the Expo development server.

To distribute a standalone app without keeping a PC running, configure an Expo EAS project, build an iOS/Android binary, and publish it through the relevant app store or internal distribution. No EAS project ID, signing credentials, store listing, or published download link is currently configured in this repository.

## Tests and checks

Run the available checks locally:

```bash
npm run typecheck
npx expo export --platform ios
```

There are no unit or end-to-end tests yet. The iOS export checks that Expo can bundle the application; it does not replace testing on a physical device.

## CI and database deployment

GitHub Actions runs the TypeScript check and an iOS Expo export on pushes and pull requests to `main`. See [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

The current MVP has **no database service or database migrations**. All data is local to the device, so there is nothing to deploy to a database. Adding cross-device sharing would require selecting and configuring a backend, defining its schema and access rules, and adding a deployment workflow; none of those steps are implemented here.

## How it was built: design document + AI agents

The intended requirements and acceptance criteria are in [SPEC.md](SPEC.md); the screen flow, local data model, and architecture are in [DESIGN.md](DESIGN.md). An AI coding assistant helped implement the Expo app and documentation. No separate autonomous coding agents or external design pipeline were used for this version.

Repository-specific instructions for future Copilot or AI coding-agent work are in [GITHUBCOPILOT.md](GITHUBCOPILOT.md).

## Project structure

```text
.
├── .github/workflows/ci.yml   # Type-check and Expo bundle checks
├── App.tsx                    # App state, navigation, screens, and UI
├── app.json                   # Expo app metadata and deep-link scheme
├── package.json               # Dependencies and commands
├── SPEC.md                    # Product scope and acceptance criteria
├── DESIGN.md                  # Architecture and data model
├── GITHUBCOPILOT.md           # Instructions for AI coding agents
└── tsconfig.json              # Strict TypeScript configuration
```

## Known limitations

- Data is stored locally; invite codes and QR links do not synchronize gardens between different devices.
- There is no account system, remote backup, or database.
- The app has no push notifications; watering reminders are calculated and shown when the app is opened.
- Watering intervals are user-entered estimates, not plant-specific advice.
- No published binary or installable store version is available yet.
- Automated unit, UI, and end-to-end tests have not been added.
