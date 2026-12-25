# KothaBolo

**Speak English. Build Confidence.** An AI English speaking tutor for the web and Android.

Talk about any topic by live voice, push to talk or typing. The tutor answers, asks questions and corrects the mistakes that matter. There is also a grammar checker, a vocabulary builder, pronunciation practice, a daily challenge, and progress pages built only from what you really did.

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): put the website online and publish the Android app
- [docs/ACCOUNTS.md](docs/ACCOUNTS.md): keys, costs, limits and payments
- [docs/ROADMAP.md](docs/ROADMAP.md): what is finished, and what was not tested
- [docs/TESTING.md](docs/TESTING.md): automatic tests, and what to try yourself
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts fit together

## Start KothaBolo on Windows

You need [Node.js](https://nodejs.org) (LTS) and [Python](https://www.python.org/downloads/) 3.11 or newer. You already have both if an earlier version ran on this PC.

1. Right-click the zip file and choose **Extract All**. Use a new folder, for example `C:\kothabolo`. Do not extract over an older version.
2. Open the `kothabolo` folder and double-click **START-KOTHABOLO**.
3. If Windows shows a blue box, click **More info**, then **Run anyway**. Windows does this with start files it does not know.

The first start takes a few minutes. The start file then does all of this by itself:

- It copies your keys from an earlier KothaBolo folder. It asks only for a key it cannot find. A secret key stays invisible while you paste it. Press Enter after pasting.
- It installs KothaBolo.
- It starts the backend and the website, and opens the browser.

To stop, close the black window. To start again, double-click the same file.

Do you prefer a terminal? Open one in the `kothabolo` folder and type `npm start`. It does the same.

## Create the tables

You do this once for each Supabase project. The start file notices when the tables are missing, copies the text for you and opens the right page. Press **Ctrl+V** there, then the green **Run** button.

To do it by hand:

1. Open `database/setup.sql`, press Ctrl+A, then Ctrl+C.
2. Open https://supabase.com/dashboard, choose your project, then **SQL Editor**.
3. Paste the text and click **Run**. `Success. No rows returned` means that it worked.

Running it a second time changes nothing. It stops with an "already exists" message.

## Your first account

Open http://localhost:3000/register and create an account. Supabase sends you an email with a link to confirm your address.

Until you add your own email service, Supabase sends only about 2 emails an hour, and only to people in your Supabase team. If no email arrives while you are testing, open your Supabase project, then **Authentication > Sign In / Providers > Email**, and switch **Confirm email** off. Switch it on again before other people use KothaBolo.

## The Android app on your phone

1. Install **Expo Go** from the Google Play Store. Connect the phone and the PC to the same Wi-Fi.
2. Open a terminal in the `kothabolo` folder. The first time, type this and wait until it finishes:

   ```
   npm run setup
   ```

3. Close the KothaBolo window if it is running. Then type:

   ```
   npm run dev:mobile
   ```

4. If Windows Firewall asks, allow access on **private networks** only.
5. Scan the QR code with Expo Go.

While this command runs, devices on the same Wi-Fi can reach your backend. Use it at home, not on public Wi-Fi.

The Android app has typing and push to talk. Live voice calls are on the website only, because Expo Go cannot run the technology behind them.

## Commands

Type these in a terminal in the `kothabolo` folder.

| Command | What it does |
| --- | --- |
| `npm start` | The same as double-clicking START-KOTHABOLO |
| `npm run doctor` | Checks that your computer has the right tools |
| `npm run setup` | Installs everything, with the Android app. It keeps your keys |
| `npm run dev` | Starts the backend and the website |
| `npm run dev:mobile` | Starts the backend and the Android app |
| `npm run check` | Runs the automatic tests |
| `npm run sync` | Updates both apps after a change in the backend's requests, `contracts/` or `database/migrations/` |

## Fix common problems

**Something does not work.** Open http://localhost:3000/setup. It tests the backend, Supabase and OpenAI, and says what is wrong.

**OpenAI says there is no credit.** The API is paid for separately from ChatGPT. Add credit at https://platform.openai.com under **Billing**.

**I need to change a key.** Open `backend/.env` in Antigravity, replace the text after the `=`, save the file, and start KothaBolo again.

**"Python was not found."** Install it from https://www.python.org/downloads/ and tick **Add python.exe to PATH** on the first screen.

**"Port 3000 is in use" or "port 8000 is in use."** KothaBolo is already running in another window. Close that window.

**The microphone does not work.** Click the icon to the left of the website address, allow the microphone and reload the page.

**"running scripts is disabled on this system."** This happens in PowerShell. Use the START-KOTHABOLO file or the Command Prompt instead.

**The phone cannot connect.** Check that both devices use the same Wi-Fi, and that Windows Firewall allows Python on private networks. Guest Wi-Fi often blocks devices from seeing each other.

**Supabase does not answer.** A free project pauses after a week without use. Open it in the Supabase dashboard and click **Restore**.

## Keep your keys safe

Your keys are in `backend/.env`. Git ignores that file, so it stays on your PC. Never paste a secret key into a chat, a screenshot, an `.env.example` file, or anything inside `apps/`. Do not share your own `kothabolo` folder as a zip, because that file is inside it.

If a secret key was shared by mistake, create a new one in that dashboard, put it in `backend/.env`, and delete the old one.
