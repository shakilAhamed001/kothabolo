# Roadmap and progress

A phase starts when the one before it works, or when its limits are written down here.

## Phase 1: Foundation (built, waiting for the test on your PC)

- [x] Project folders, settings files and Git repository
- [x] Backend with a health check, one error format and automatic tests
- [x] Website start page that shows the real setup status
- [x] Android app start screen that connects to the backend
- [x] One-command install, start and check
- [x] Guides for setup, architecture and accounts
- [ ] `npm run setup` and `npm run dev` work on your Windows PC
- [ ] The app opens in Expo Go on a real Android phone

Tested so far on a Linux computer only. The Android code was compiled, and the same screen was checked in a browser. It has not run on an Android device yet.

## Phase 2: Design

Design system, landing page and other public pages, login and registration screens, dashboard, topic selection, AI tutor screen, Android navigation.

Buttons that need a later phase will be left out or clearly marked, so nothing pretends to work.

## Phase 3: Database and login

Supabase project, database tables, privacy rules (Row Level Security), registration, login, password reset, profiles.

## Phase 4: AI tutor by text

Tutor instructions, five personalities, three levels, conversation memory, protection against messages that try to override the tutor.

## Phase 5: Live voice

Microphone, spoken replies, live transcript, pause and mute, reconnection. Starts with a comparison of OpenAI's two voice services.

## Phase 6: Talk About Anything

Any topic, suggested topics, random topic, natural follow-up questions, corrections during the conversation.

## Phase 7: Learning modules

Grammar correction, vocabulary builder, pronunciation practice, daily challenges.

## Phase 8: Progress

Dashboard, conversation reports, history, charts based only on real activity.

## Phase 9: Subscriptions

Plans, usage limits checked by the backend, payment options for Bangladesh.

## Phase 10: Testing and launch

Security review, performance, website launch, Android release, final guides.
