# Záhradný denník — Design document

## 1. Design goals

- Keep the experience small and quick to understand.
- Use Slovak labels throughout the user interface.
- Make garden care, rather than event photos, the central concept.
- Work in Expo Go without a custom native build.
- Persist the prototype locally and avoid implying that data is shared remotely.

## 2. Architecture

```text
Expo / React Native
├── App.tsx
│   ├── Home: saved gardens and summary
│   ├── Garden: plants, care tasks, and garden information
│   ├── Plant: care history and notes
│   └── Create/join forms
├── AsyncStorage: local JSON persistence
└── React Native Share + Linking + QRCode SVG
```

The current app is a single-screen-file prototype. React state holds the active page and in-memory garden data; an effect loads and saves the full garden list through AsyncStorage. There is no API client, backend, or database.

## 3. Navigation and screens

```text
Home
├── Create garden
├── Join garden by code
└── Garden
    ├── Plants ──► Plant detail / notes
    ├── Care tasks ──► Record watering
    └── Garden info ──► Invite code / QR / members
```

Navigation is implemented with a small `Page` state union in `App.tsx`, not a routing library. Garden tabs use local state. A deep link matching `zahradnydennik://join/{CODE}` opens the join screen and fills in the code.

## 4. Data model

```text
Garden
  id, code, name, place, owner, myName
  members: Member[]
  plants: Plant[]

Member
  name, role ("admin" | "member")

Plant
  id, name, species, place
  waterEveryDays, wateredAt
  notes: Note[]

Note
  id, text, date, kind ("care" | "note")
```

All records are serialized as one JSON value in AsyncStorage under `zahradny-dennik-data-v1`. IDs and invite codes are generated in the app. Invite-code uniqueness is checked against the locally stored gardens only.

## 5. Care status

The app compares the current time with a plant's `wateredAt` timestamp and computes whole elapsed days. A plant is marked due when:

```text
elapsed whole days >= waterEveryDays
```

Pressing the watering action updates `wateredAt` and prepends a care note. The interval is configurable by the user and is only a reminder; it does not adapt to season, soil, light, pot, or plant health.

## 6. Visual direction

The interface uses a warm cream background, forest-green surfaces, muted leaf tones, and small gold accents. Plant marks are decorative text glyphs rather than botanical images. Layout is designed for a narrow mobile screen and uses standard React Native controls.

## 7. Persistence, privacy, and sharing

- Garden data stays in the app's local AsyncStorage.
- No data is sent to a server by the application.
- The QR encodes a custom-scheme URL and the share sheet shares the garden name and code.
- A different device cannot resolve a code unless it already has a matching garden stored locally.
- There is no encryption, cloud backup, or account-based recovery in this prototype.

## 8. Future backend boundary

If real collaboration is added, replace the local repository operations with a backend abstraction. The backend would need authenticated membership checks, unique codes, participant and garden access rules, data migrations, and a deployment process. Do not add a remote database without updating the privacy model and `SPEC.md`.
