# How KothaBolo is built

```
Website (Next.js) ─────┐                    ┌── Supabase: login and database
                       ├── Backend (FastAPI)┤
Android app (Expo) ────┘                    └── Google Gemini: the AI tutor
        │                                            │
        └──── live voice audio (both apps) ──────────┘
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

The website and the Android app work the same way. Here, “the app” means either one.

1. The app asks the backend for a call.
2. The backend checks the login and the remaining minutes, then asks Google for a pass ([ephemeral token](https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens)). The pass works for one call and stops working when the time is up. The tutor's instructions are inside it, so the app cannot change them. The app never sees our key.
3. The app connects to Gemini Live with the pass, over a WebSocket. It sends the microphone and plays the tutor's voice. A detour through our server would add delay.
4. The app sends the transcript to the backend, which saves it and writes the report at the end.

One limit: when a student leaves a call early, the unused minutes come back, but the pass works until its own end. Someone with technical skill could keep talking for those few minutes without KothaBolo counting them.

`contracts/live-call.ts` runs the call in both apps. Only the microphone and the loudspeaker differ: `apps/web/src/lib/live-audio.ts` uses the browser, and `apps/mobile/modules/call-audio` is a small piece of our own Android code. It puts the phone in call mode, so that the phone removes the echo of its loudspeaker. Expo Go does not contain that code and shows push to talk instead.

Push to talk works without a live call: the app sends a recording, the backend turns it into text and answers, and the device reads the answer aloud with its own voice.

## Why Gemini

OpenAI needs prepaid credit. Gemini has a free version for text, speech recognition and live voice, and works in Bangladesh. `backend/app/services/ai.py` is the only backend file that talks to it, and `contracts/live-call.ts` the only one in the apps, so another service can replace it later. The rules for the free version are in [ACCOUNTS.md](ACCOUNTS.md).
