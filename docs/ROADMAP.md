# Progress

Version 1.3.0, 26 December 2026. All ten phases are written. This page says what was tested and what was not.

| Phase | State |
| --- | --- |
| 1. Foundation | Finished. Runs on the owner's Windows PC |
| 2. Design | Finished |
| 3. Database and login | Finished. Tested with a local Supabase |
| 4. AI tutor by text | Written. Tested with a stand-in for Gemini |
| 5. Live voice | Written, for the website and the Android app. Tested with a stand-in for Gemini |
| 6. Talk About Anything | Written. Tested with a stand-in for Gemini |
| 7. Learning modules | Written. Tested with a stand-in for Gemini |
| 8. Progress | Finished |
| 9. Subscriptions | Plans and daily limits work. Payments are not built |
| 10. Testing and launch | Tests, security review and guides are done. Going online needs the owner's accounts |

## Changed in 1.3.0

- Live voice in the Android app, with mute, pause and interrupting the tutor. It pauses when the student opens another app.
- The app was tested as a real Android 16 app in an emulator: connecting, registering, a live call with pause, reconnecting and the end of the time, typing, push to talk and the report.

## Changed in 1.2.0

- The Android app is an APK file that you can install. It asks once for the address of KothaBolo and remembers it. Without `https://` it only accepts addresses inside a home network, because passwords travel over it.
- `npm run phone` lets the phone reach the PC and shows the address.
- `npm run online` puts the backend on Vercel's free plan.

## Changed in 1.1.1

- `npm start` asks Google whether the Gemini key works, says why if it does not, and asks for another one.
- A key that was pasted twice, in quotes, or together with its name is repaired.
- The setup page shows Google's own reason. A real key that is not allowed to answer yet is no longer called a wrong key.

## Changed in 1.1.0

The tutor runs on Google Gemini's free version instead of OpenAI, which needs prepaid credit. The last version for OpenAI is 1.0.1, in the Git history.

## Not tested

- [ ] The real Gemini: the quality of the tutor's answers, the sound of the live voice, and how long the free limits last. Google's real service did accept the form of every request, but without a real key it does not answer them
- [ ] Every feature with the owner's own Supabase project. Registering and confirming an email worked
- [ ] `START-KOTHABOLO.bat` on Windows. Smart App Control blocked it on the owner's PC. `npm start` works there
- [ ] The Android app on a real phone: how good the microphone, the loudspeaker and the echo removal are. In the emulator the app worked, with the stand-in for Gemini. The installable file for phones is a different build from the same code
- [ ] `npm run online` with a real Vercel account, `npm run phone` on Windows, and the live website
- [ ] "Continue with Google"

## Left to do

- [ ] Payments: see [ACCOUNTS.md](ACCOUNTS.md)
- [ ] A dark theme in the Android app
- [ ] A review of the privacy and terms pages by someone who knows the law
- [ ] A support email in `apps/web/.env.local`
- [ ] Final prices

## Security review

Checked on 25 December 2026:

- The secret keys exist only in `backend/.env`. They are not in the website's files, the Git history or the zip.
- Students can read only their own rows in the database, and cannot change their plan or usage. Tests try to break this.
- The backend checks every login itself, limits the number and size of requests, and hides technical details in errors.
- Messages from students cannot change the tutor's rules on their own: they are sent separately from the instructions, and the instructions say to ignore such attempts. No AI is perfectly safe against this.
- `npm audit` finds nothing in the website, and `pip-audit` finds nothing in the backend. In the Android app it reports 8 warnings (2 high) in packages that Expo and the icon library use. They have no safe update yet. They concern reading hostile drawings or file patterns, and the app only draws its own icons. Update when Expo does.
