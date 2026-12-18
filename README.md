# Who presents today? — Google Meet add-on

Spinning wheel that picks today's presenter. Runs standalone and as a Google Meet add-on.

| File | Purpose |
|---|---|
| `index.html` | Standalone wheel |
| `sidepanel.html` | Meet side panel: "Open wheel for everyone" starts the activity |
| `mainstage.html` | Wheel on the Meet main stage; spins are synced to all participants through Firebase Realtime Database |
| `wheel.js` | Wheel logic and the team list (`TEAM`) |
| `config.js` | Google Cloud project number and sync database URL |
| `firebase/database.rules.json` | Security rules of the sync database |
| `listing/` | Marketplace store listing images |
| `deployment.json` | Workspace add-on deployment manifest |
| `vendor/meet.addons.mjs` | `@googleworkspace/meet-addons` 1.2.0 |

Hosted on GitHub Pages: https://rs-roadsoft.github.io/meet-wheel/

Operations, infrastructure and troubleshooting: [docs/OPERATIONS.md](docs/OPERATIONS.md).
