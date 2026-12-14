# Záhradný denník — Product specification

## 1. Purpose

Záhradný denník is a simple Slovak mobile app for keeping track of plants and their care. It is intentionally a small local-first project rather than a full social network or photo gallery.

## 2. Users

- **Garden administrator:** creates a garden and can share its invite code.
- **Garden member:** joins a garden visible on the same device and can add plants, water them, and write notes.

The current implementation does not authenticate users or enforce different capabilities for administrators and members.

## 3. Functional requirements

### Gardens

- The home screen lists gardens saved on the device.
- A garden has a required name, optional location, invite code, member list, and plants.
- A user can create a garden and become its administrator.
- A user can enter a garden code and nickname to join a garden already stored on that device.
- Garden information displays members, a QR code containing a deep link, and a system share action.

### Plants and care

- A plant has a required display name, optional species and location, watering interval, last-watered timestamp, and dated notes.
- Watering interval is an integer from 1 to 60 days.
- The app marks a plant as due when the number of whole days since its last watering is at least its configured interval.
- A user can record watering. The app updates the last-watered timestamp and adds a care entry to the plant history.
- A user can add a dated free-text note to a plant.
- A care screen lists every plant and its current watering status.
- Watering intervals are reminders only and must not be presented as horticultural advice.

### Persistence

- Garden, member, plant, and note data is saved in AsyncStorage under `zahradny-dennik-data-v1`.
- Sample gardens are provided on a first launch when no saved data exists.
- Saved data is restored on the next launch of the same app installation.

## 4. Acceptance checks

- [ ] A garden can be created with a name; its code is unique among gardens on the device.
- [ ] A plant cannot be saved with an empty name or an invalid watering interval.
- [ ] Recording watering clears a due status and appears in the plant history.
- [ ] Adding a note displays its text and date in the plant history.
- [ ] A garden and its plant records remain after restarting the app.
- [ ] A known local invite code opens the join flow; an unknown code produces a not-found message.
- [ ] The code and QR deep link are visible on the garden information screen.
- [ ] TypeScript checking and the iOS Expo export complete successfully.

## 5. Non-goals for this version

- Cross-device synchronization or remote database
- Accounts, authentication, or server-enforced roles
- Push notifications or background watering reminders
- Plant identification, care recommendations, or weather integration
- Photo uploads, social feeds, likes, and public garden discovery
- App Store or Play Store publication

## 6. Important scope note

Invite codes and QR codes are interface affordances in this local prototype. The join operation only works if the matching garden data is already present on the same device. Do not describe the current app as providing real multi-user synchronization.
