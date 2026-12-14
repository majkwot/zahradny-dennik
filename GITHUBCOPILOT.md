# Instructions for GitHub Copilot and coding agents

## Project context

This repository contains **Záhradný denník**, a compact Slovak-language Expo / React Native prototype for garden and plant care. Product scope is in `SPEC.md`; architecture and current limitations are in `DESIGN.md`.

## Rules for changes

- Keep the application UI in Slovak.
- Preserve the garden-care focus; do not turn it into an event gallery or social photo app.
- Treat the local-only behavior as intentional. Never claim invite codes synchronize across devices.
- Do not add a database, authentication, secrets, or external service configuration without an explicit request and an update to the product/design docs.
- Keep watering dates as user-facing reminders, not authoritative plant-care advice.
- Prefer Expo Go-compatible dependencies and existing project conventions.
- Keep changes focused and update `README.md`, `SPEC.md`, or `DESIGN.md` when behavior or scope changes.
- Never commit API keys, credentials, signing files, or personal data.

## Validation

Before reporting a code change as complete, run:

```bash
npm run typecheck
npx expo export --platform ios
```

There is currently no unit-test suite. Do not report tests that were not run.

## Agent workflow

1. Read `SPEC.md`, `DESIGN.md`, and the relevant code before editing.
2. Make a small implementation change that matches the documented scope.
3. Run the validation commands above and report any limitations plainly.
4. If a request would change persistence, sharing, permissions, or privacy, update the docs and make the scope explicit.
