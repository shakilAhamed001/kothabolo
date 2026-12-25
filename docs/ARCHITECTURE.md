# How KothaBolo is built

```
Website (Next.js) ─────┐                    ┌── Supabase: login and database
                       ├── Backend (FastAPI)┤
Android app (Expo) ────┘                    └── OpenAI: the AI tutor
        │                                            │
        └──── live voice audio (Phase 5) ────────────┘
```

The website and the Android app are the parts students see. The backend holds the secret keys, checks who is asking, applies the usage limits and saves the results. Both apps use the same backend, so a student sees the same progress in each.

Today the two apps talk to the backend. The Supabase, OpenAI and live voice connections are planned.

## Folders

```
kothabolo/
  apps/web/             Website
    src/app/            Pages
    src/components/     Reusable pieces of the screen
    src/lib/            Code that talks to the backend
  apps/mobile/          Android app
    src/app/            Screens
    src/lib/            Code that talks to the backend
  backend/
    app/api/            Endpoints: the addresses the apps call
    app/core/           Settings and error handling
    app/schemas/        The exact shape of requests and responses
    tests/              Automatic tests
  contracts/            What both apps share: the API description, topics and levels
  database/             SQL files that build the database (from Phase 3)
  docs/                 These guides
  scripts/              The code behind the "npm run" commands
```

## Main versions

Checked on 25 December 2026. The lock files and `backend/requirements.txt` hold the exact versions.

| Part | Version |
| --- | --- |
| Node.js | 22.13+, 24.3+ or 26+ (Expo SDK 58 does not support 23 or 25) |
| Python | 3.11 or newer |
| Next.js / React | 16.5.3 / 19.3.1 |
| Expo SDK / React Native | 58 / 0.88.2 |
| FastAPI | 0.168.4 |

## Decisions

**Each app installs its own packages.** The website and Expo need slightly different React versions. Separate `node_modules` folders stop them from clashing.

**The backend describes the API once.** `npm run sync` turns that description into TypeScript types for both apps. If the backend changes and an app does not, the checks fail instead of a student finding the problem.

**Shared lists live in `contracts/`.** Topics, levels and the list of features that are open are written once and copied into both apps by `npm run sync`. `npm run check` fails if the copies differ.

**Unfinished features say so.** `contracts/availability.ts` holds one switch for accounts and one for the tutor. While a switch is off, the screens explain that the feature is not open and its form stays locked.

**Settings live beside the part that uses them.** Each part has its own `.env.example`, so a secret backend key has no reason to be near website code. The backend also refuses to start if the two Supabase keys are swapped.

**A server with no settings acts as production.** The setup page and the API documentation only appear when `ENVIRONMENT=development` or `test`, so forgetting a setting cannot expose them.

**New Supabase keys only.** Supabase plans to retire the older `anon` and `service_role` keys in early 2027, so KothaBolo uses the publishable and secret keys. ([Supabase documentation](https://supabase.com/docs/guides/getting-started/api-keys))

## Plan for live voice (Phase 5)

The student's device will send audio straight to OpenAI over WebRTC, the technology behind browser video calls, because a detour through our server would add delay. The backend will start each session with the permanent key, after checking the student's login and remaining minutes. The device never receives that key.

OpenAI now offers two suitable services, and we will test both before choosing. ([OpenAI voice guide](https://developers.openai.com/api/docs/guides/voice-webrtc))

| | GPT-Live | Realtime API |
| --- | --- | --- |
| Example model in the documentation | `gpt-live-1.2` | `gpt-realtime-2.1` |
| Price | $0.05 per active minute | $32 in and $64 out per million audio tokens |
| How a session starts | Backend passes the connection offer to OpenAI | Same, or a short-lived key for the device |

Expo Go cannot run WebRTC, so from Phase 5 the Android app will need its own test build. Expo can create one in the cloud.
