# Roadmap and progress

A phase starts when the one before it works, or when its limits are written down here.

## Phase 1: Foundation (finished)

- [x] Project folders, settings files, Git repository, backend, website and Android app
- [x] The website and backend run and connect on the owner's Windows PC (25 December 2026)
- [ ] The app opens in Expo Go on a real Android phone

## Phase 2: Design (built, waiting for your review)

- [x] Design system: colours, font, buttons, forms and the tutor character
- [x] Home, about, features, pricing, contact, privacy and terms pages
- [x] Login, registration and password screens. They are locked until Phase 3
- [x] Student home, practice, topics, tutor, progress and profile screens
- [x] A working microphone test on the website
- [x] Android navigation with the same five places, and matching screens
- [ ] The owner has reviewed the design on a PC and an Android phone

Still open: the privacy and terms pages are drafts and need a proper review before launch. Prices are not decided. The contact page needs a support email in `apps/web/.env.local`. The Android screens were checked in a browser only.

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
