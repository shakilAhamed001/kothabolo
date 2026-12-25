# How KothaBolo is built

```
Website (Next.js) ─────┐                    ┌── Supabase: login and database
                       ├── Backend (FastAPI)┤
Android app (Expo) ────┘                    └── OpenAI: the AI tutor
        │                                            │
        └──── live voice audio (website) ────────────┘
```

The website and the Android app are the parts students see. The backend holds the secret keys, checks who is asking, applies the usage limits and saves the results. Both apps use the same backend, so a student sees the same progress in each.

The apps talk to Supabase directly only to log in. Everything else goes through the backend.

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
    app/services/       The tutor, conversations, limits and the database
    app/schemas/        The exact shape of requests and responses
    tests/              Automatic tests
  contracts/            What both apps share: the API description, lists, plans and shared code
  database/             SQL files that build the database 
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

**Shared lists live in `contracts/`.** Topics, levels, plans and the code both apps need are written once and copied into both apps by `npm run sync`. `npm run check` fails if the copies differ.

**Settings live beside the part that uses them.** Each part has its own `.env.example`, so a secret backend key has no reason to be near website code. The backend also refuses to start if the two Supabase keys are swapped.

**A server with no settings acts as production.** The setup page and the API documentation only appear when `ENVIRONMENT=development` or `test`, so forgetting a setting cannot expose them.

**New Supabase keys only.** Supabase plans to retire the older `anon` and `service_role` keys in early 2027, so KothaBolo uses the publishable and secret keys. ([Supabase documentation](https://supabase.com/docs/guides/getting-started/api-keys))

**Limits are counted in the database.** One database function checks the limit and counts the use in a single step, so two requests at the same moment cannot both slip through.

## How live voice works

1. The browser asks the backend for a call and sends its connection offer.
2. The backend checks the login and the remaining minutes, then starts the call at OpenAI with the secret key. The browser never sees that key.
3. The sound goes straight between the browser and OpenAI over WebRTC, the technology behind browser video calls. A detour through our server would add delay.
4. The backend ends the call when the time is up, even if the browser tries to stay.
5. The browser sends the transcript to the backend, which saves it and writes the report at the end.

KothaBolo uses `gpt-realtime-2.1-mini` for this. The models can be changed in `backend/.env`. ([OpenAI guide](https://developers.openai.com/api/docs/guides/realtime-webrtc))

The Android app uses push to talk: it sends a recording, the backend turns it into text and answers, and the phone reads the answer aloud with its own voice. OpenAI switches off its separate text-to-speech models on 6 January 2027, so KothaBolo does not use them. Expo Go cannot run WebRTC, so live calls would need a separate build.
