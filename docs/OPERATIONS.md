# Operations

Everything needed to change, redeploy or repair the "Who presents today?" Meet add-on without starting from scratch.

## How it works

```
Meet side panel (sidepanel.html)
  └─ "Open wheel for everyone" → startActivity(mainStageUrl)
        └─ Meet shows "Join activity" to other participants
Meet main stage (mainstage.html), one per participant
  ├─ getMeetingInfo() → meetingId → room key
  ├─ spin: PUT  {SYNC_DB_URL}/spins/{room}.json   {id,pick,jitter,turns,dur,at}
  └─ listen: EventSource on the same path → every client animates the same spin
```

- A spin is deterministic: every client gets the same `{pick, jitter, turns, dur}` and lands on the same segment.
- A late joiner receives the last spin. If it is older than 15 s it is shown without animation.
- Outside Meet (plain browser) the page falls back to local spins.
- Sync diagnostics (`sync: <state> · sent N · recv N`) appear as a grey line at the bottom of the main stage only when sync has a problem. **Alt+D** toggles it on demand.
- Verified with 2 participants on 2026-12-18.

## Infrastructure

| What | Where |
|---|---|
| Code | `github.com/rs-roadsoft/meet-wheel`, branch `main` |
| Hosting | GitHub Pages, https://rs-roadsoft.github.io/meet-wheel/. The repo must stay public, because the org plan doesn't allow private Pages |
| GCP project | `rs-meet-wheel`, project number `33882132065` |
| Add-on deployment | `projects/33882132065/deployments/meet-wheel`, manifest = `deployment.json` |
| OAuth consent screen | Internal (org only) |
| Marketplace | Google Workspace Marketplace SDK in the same project, **Private** visibility, HTTP deployment above. Listing: https://workspace.google.com/marketplace/app/who_presents_today/33882132065 |
| Install | Admin install for the whole `rs-roadsoft.com` domain |
| Sync DB | Firebase Realtime Database `rs-meet-wheel-default-rtdb`, `europe-west1`, https://rs-meet-wheel-default-rtdb.europe-west1.firebasedatabase.app |

## Common changes

**Change the team list.** Edit `TEAM` (and `COLORS`, one per person) in `wheel.js`, then push to `main`. Pages redeploys in about 1 minute. No add-on redeploy is needed.

**Change the manifest** (`deployment.json`):

```bash
gcloud auth login --no-launch-browser   # org session expires often; reauth when gcloud says so
gcloud workspace-add-ons deployments replace meet-wheel --deployment-file=deployment.json --project=rs-meet-wheel
gcloud workspace-add-ons deployments describe meet-wheel --project=rs-meet-wheel
```

**Change the DB rules** (`firebase/database.rules.json`):

```bash
curl -X PUT -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  --data-binary @firebase/database.rules.json \
  "https://rs-meet-wheel-default-rtdb.europe-west1.firebasedatabase.app/.settings/rules.json"
```

The rules allow anyone to read and write only `spins/{room}`, and only a spin-shaped object. There is no other data in the DB.

**Install for yourself only, for testing**: `gcloud workspace-add-ons deployments install meet-wheel --project=rs-meet-wheel`.

**Marketplace listing / admin install** is done in the browser: Cloud Console → APIs & Services → Google Workspace Marketplace SDK (App Configuration, Store Listing). Then admin.google.com → Apps → Google Workspace Marketplace apps. Console pages ask for passkey re-auth, which only a human can do.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Everyone sees their own wheel | Press Alt+D on the main stage and check the line. `sent 0` means the write failed: look at the DB rules and the network. `recv 0` on the other side means they are not on the same meeting room, or EventSource is blocked |
| `Meet Add-on SDK error: An unexpected error has occurred` at `createCoDoingClient` | Meet's built-in CoDoing API does not work for this add-on. This is why sync goes through Firebase. Don't switch back without testing with 2+ people |
| "Join activity" button is greyed out | That participant is screen sharing. Stop presenting first |
| Changes are not visible in Meet | Pages/browser cache. The side panel adds `?v=timestamp` to the main stage URL. Reopen the side panel |
| `gcloud ... Reauthentication failed. cannot prompt during non-interactive execution` | Run `gcloud auth login --no-launch-browser` in a real terminal. The plain `gcloud auth login` redirect to localhost may fail |
| `curl .../projects/$P:addFirebase` returns 404 in zsh | `$P:a` is a zsh modifier. Write `${P}:addFirebase` |
| `gsuiteaddons.deployments.create` permission denied right after creating the project | IAM propagation. Retry after about 1 minute |

## Rebuilding from zero

1. Create a GCP project and enable `gsuiteaddons.googleapis.com`, `appsmarket-component.googleapis.com`, `firebase.googleapis.com` and `firebasedatabase.googleapis.com`.
2. Configure an Internal OAuth consent screen.
3. Put the new project number in `config.js`, push, and check that Pages serves it.
4. `gcloud workspace-add-ons deployments create meet-wheel --deployment-file=deployment.json --project=<id>`
5. Firebase:
   - `POST https://firebase.googleapis.com/v1beta1/projects/<id>:addFirebase`
   - `POST https://firebasedatabase.googleapis.com/v1beta/projects/<number>/locations/europe-west1/instances?databaseId=<id>-default-rtdb` with body `{"type":"DEFAULT_DATABASE"}`
   - Upload the rules (see above) and update `SYNC_DB_URL` in `config.js`.
6. In Marketplace SDK App Configuration, choose Private and a Workspace add-on with an HTTP deployment. Fill in the Store Listing using the images from `listing/`, publish, then do the admin install.
