# KothaBolo

**Speak English. Build Confidence.** An AI English speaking tutor for the web and Android. It runs on free services: Supabase and Google Gemini.

Talk about any topic by live voice, push to talk or typing. The tutor answers, asks questions and corrects the mistakes that matter. There is also a grammar checker, a vocabulary builder, pronunciation practice, a daily challenge, and progress pages built only from what you really did.

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): put the website online and publish the Android app
- [docs/ACCOUNTS.md](docs/ACCOUNTS.md): keys, costs, limits and payments
- [docs/ROADMAP.md](docs/ROADMAP.md): what is finished, and what was not tested
- [docs/TESTING.md](docs/TESTING.md): automatic tests, and what to try yourself
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts fit together

## Start KothaBolo on Windows

You need [Node.js](https://nodejs.org) (LTS) and [Python](https://www.python.org/downloads/) 3.11 or newer. You already have both if an earlier version ran on this PC.

1. Right-click the zip file and choose **Extract All**. Use a new folder, for example `C:\kothabolo`. Do not extract over an older version.
2. Open the `kothabolo` folder. Click the address bar at the top of the window, type `cmd` and press Enter. A black window opens in the right folder.
3. Type this and press Enter:

   ```
   npm start
   ```

The first start takes a few minutes. KothaBolo then does all of this by itself:

- It copies your keys from an earlier KothaBolo folder. It asks only for a key it cannot find. The first time, that is the free Gemini key: your browser opens the page where you make it. A secret key stays invisible while you paste it. Press Enter after pasting.
- It installs KothaBolo.
- It starts the backend and the website, and opens the browser.

To stop, close the black window. To start again, repeat steps 2 and 3.

You can also double-click **START-KOTHABOLO**, which does the same. Many PCs block it, because Windows Smart App Control does not allow start files from the internet. Leave Smart App Control on and use `npm start`.

## Create the tables

You do this once for each Supabase project. KothaBolo notices when the tables are missing, copies the text for you and opens the right page. Press **Ctrl+V** there, then the green **Run** button.

To do it by hand:

1. Open `database/setup.sql`, press Ctrl+A, then Ctrl+C.
2. Open https://supabase.com/dashboard, choose your project, then **SQL Editor**.
3. Paste the text and click **Run**. `Success. No rows returned` means that it worked.

Running it a second time changes nothing. It stops with an "already exists" message.

## Your first account

Open http://localhost:3000/register and create an account. Supabase sends you an email with a link to confirm your address.

Until you add your own email service, Supabase sends only about 2 emails an hour, and only to people in your Supabase team. If no email arrives while you are testing, open your Supabase project, then **Authentication > Sign In / Providers > Email**, and switch **Confirm email** off. Switch it on again before other people use KothaBolo.

## The Android app on your phone

You need the file `kothabolo-1.3.0.apk`. Open it on the phone and tap **Install**. Android asks you to allow installing from that app, because the file does not come from the Play Store.

The app needs the KothaBolo backend. It asks for the address once. There are two ways.

### With your PC, at home

1. Connect the phone and the PC to the same Wi-Fi.
2. Close the KothaBolo window if it is running. Open a terminal in the `kothabolo` folder and type:

   ```
   npm run phone
   ```

3. If Windows Firewall asks, allow access on **private networks** only.
4. The window shows an address such as `192.168.1.5:8000`. Type it in the app and tap **Connect**.

The PC must stay on. While this command runs, devices on the same Wi-Fi can reach your backend. Use it at home, not on public Wi-Fi.

### Without your PC, from anywhere

Type this in the same folder:

```
npm run online
```

It puts the backend on [Vercel](https://vercel.com), which is free for personal use. The first time, your browser opens and you make a free account. At the end you get an address for the app. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the limits.

The app has live voice, push to talk and typing. **Expo Go** cannot do live voice.

To change the app itself, use `npm run setup` once and then `npm run dev:mobile`, with **Expo Go** on the phone.

## Commands

Type these in a terminal in the `kothabolo` folder.

| Command | What it does |
| --- | --- |
| `npm start` | Gets everything ready, starts KothaBolo and opens the browser |
| `npm run phone` | The same, and lets the Android app on your phone reach this PC |
| `npm run online` | Puts the backend on a free server, so the app works without your PC |
| `npm run doctor` | Checks that your computer has the right tools |
| `npm run setup` | Installs everything, with the Android app. It keeps your keys |
| `npm run dev` | Starts the backend and the website |
| `npm run dev:mobile` | Starts the backend and the Android app |
| `npm run check` | Runs the automatic tests |
| `npm run sync` | Updates both apps after a change in the backend's requests, `contracts/` or `database/migrations/` |

## Fix common problems

**Something does not work.** Open http://localhost:3000/setup. It tests the backend, Supabase and Gemini, and says what is wrong.

**Google refuses the Gemini key.** Close KothaBolo with Ctrl+C and run `npm start` again. It tests the key, shows Google's reason, and asks for another key.

1. On https://aistudio.google.com/apikey, use the copy button beside the key. Do not select the key by hand.
2. In the black window, right-click once and press Enter. You will not see the key, so do not paste it again.
3. If a fresh key is refused too, click **Create API key** again and choose a new project.
4. If Google asks you to verify your phone number, do that in AI Studio first.

**"KothaBolo has used all of its free AI for today."** Google's free limit is used up. The message says when it works again. See [docs/ACCOUNTS.md](docs/ACCOUNTS.md).

**Live voice stops, but typing works.** Live voice has its own free limit. Wait a few minutes, or type.

**I need to change a key.** Open `backend/.env` in Antigravity, replace the text after the `=`, save the file, and start KothaBolo again.

**"Python was not found."** Install it from https://www.python.org/downloads/ and tick **Add python.exe to PATH** on the first screen.

**"Port 3000 is in use" or "port 8000 is in use."** KothaBolo is already running in another window. Close that window.

**"DLL load failed" or "An Application Control policy has blocked this file."** Smart App Control blocked a part of KothaBolo. Leave it on, and send the full message to your AI helper.

**The microphone does not work.** Click the icon to the left of the website address, allow the microphone and reload the page.

**"running scripts is disabled on this system."** This happens in PowerShell. Use the Command Prompt (`cmd`) instead.

**The phone cannot connect.** Check that `npm run phone` is running, that both devices use the same Wi-Fi, and that Windows Firewall allows Python on private networks. Open `http://` + the address + `/api/v1/health` in the phone's browser: if that does not say `ok`, the Wi-Fi or the firewall is the reason. In Windows, the Wi-Fi must be set to **Private network** (Settings > Network & internet > Wi-Fi > your network). Guest Wi-Fi often blocks devices from seeing each other.

**"The database tables are missing."** Do the step [Create the tables](#create-the-tables), then click **Try again**.

**Supabase does not answer.** A free project pauses after a week without use. Open it in the Supabase dashboard and click **Restore**.

## Keep your keys safe

Your keys are in `backend/.env`. Git ignores that file, so it stays on your PC. Never paste a secret key into a chat, a screenshot, an `.env.example` file, or anything inside `apps/`. Do not share your own `kothabolo` folder as a zip, because that file is inside it.

If a secret key was shared by mistake, create a new one in that dashboard, put it in `backend/.env`, and delete the old one.
