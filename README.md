# KothaBolo

**Speak English. Build Confidence.** An AI English speaking tutor for the web and Android.

Phases 1 and 2 (the foundation and the design) are built: a website, an Android app and a backend that talk to each other. There is no login or AI tutor yet. Those arrive in later phases, listed in [docs/ROADMAP.md](docs/ROADMAP.md).

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts fit together, and why
- [docs/ROADMAP.md](docs/ROADMAP.md): what is finished and what comes next
- [docs/ACCOUNTS.md](docs/ACCOUNTS.md): accounts, keys and costs

## Start KothaBolo for the first time

These steps are for Windows. On macOS or Linux, only step 1 differs.

### 1. Put the folder in a simple place

Move the `kothabolo` folder to `C:\kothabolo`. Avoid the Desktop and Documents folders if OneDrive syncs them, because it slows down or locks project files.

### 2. Open it in Antigravity

Open `C:\kothabolo` as your folder. Then open the terminal with the menu **Terminal > New Terminal**.

If your version of Antigravity has no Terminal menu, open Windows PowerShell from the Start menu instead and type `cd C:\kothabolo`. Every command below works the same there.

A terminal is a place to type commands. Type one line, press Enter, and wait until it finishes before typing the next. Run every command in this guide from the `kothabolo` folder.

### 3. Check your computer

```
node --version
npm run doctor
```

The first command shows your Node.js version. The second checks Node.js, Python and Git, and tells you where to get anything that is missing.

If the first command says `node` is not recognized, install the **LTS** version from https://nodejs.org. Then close Antigravity completely, open it again and repeat this step.

### 4. Install everything

```
npm run setup
```

This downloads the building blocks and creates your private settings files. It takes a few minutes. It is finished when you see `✓ KothaBolo is installed`.

### 5. Start it

```
npm run dev
```

Open http://localhost:3000 for the website, and http://localhost:3000/setup for the setup status. That second page should say **Backend: Connected** and show which keys are still missing. It exists only on your PC, not on the live website.

To stop, click the terminal and press **Ctrl+C**.

## See the Android app on your phone

1. Install **Expo Go** from the Google Play Store.
2. Connect the phone and the PC to the same Wi-Fi.
3. If KothaBolo is running, stop it with Ctrl+C. Then run:

   ```
   npm run dev:mobile
   ```

4. If Windows Firewall asks, allow access on **private networks** only.
5. Scan the QR code with Expo Go. Open the **Profile** tab. Backend should say **Connected**.

While this command runs, devices on the same Wi-Fi can reach your backend. Use it at home, not on public Wi-Fi.

## Commands

| Command | What it does |
| --- | --- |
| `npm run doctor` | Checks that your computer has the right tools |
| `npm run setup` | Installs everything. Safe to repeat; it keeps your keys |
| `npm run dev` | Starts the backend and the website |
| `npm run dev:mobile` | Starts the backend and the Android app |
| `npm run check` | Runs every automatic test. Do this before saving to Git |
| `npm run sync` | Updates both apps after the backend's requests or a file in `contracts/` changes |

While KothaBolo is running, http://localhost:8000/docs lists every backend endpoint and lets you try each one.

## Get a newer version

1. Stop KothaBolo with Ctrl+C.
2. Extract the new version into a **new** folder. Do not extract it over the old one, because leftover files can break the website.
3. Copy `backend/.env` from the old folder to the same place in the new one. That file holds your keys.
4. In the new folder, run `npm run setup`, then `npm run dev`.

Keep the old folder until the new one works.

## Fix common problems

**"running scripts is disabled on this system."** PowerShell is blocking npm. Run this once, answer `Y`, then try again. It lets your own Windows user run local scripts:

```
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

**"Python was not found."** Install it from https://www.python.org/downloads/ and tick **Add python.exe to PATH** on the first screen. Then reopen Antigravity.

**"port 8000 is in use."** KothaBolo is already running in another terminal. Press Ctrl+C there.

**The setup page says "Not connected."** Look in the terminal for the first red error and paste it to your AI helper.

**The phone says "Not connected."** Check that both devices use the same Wi-Fi and that Windows Firewall allows Python on private networks. Guest Wi-Fi often blocks devices from seeing each other.

## Keep your keys safe

Your keys go in `backend/.env`. Git ignores that file, so it stays on your PC. Never paste a secret key into a chat, a screenshot, an `.env.example` file, or anything inside `apps/`.
