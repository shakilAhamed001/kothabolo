# Put KothaBolo online

Do this when KothaBolo works on your PC. I did not carry out these steps, because they need your own accounts. The settings come from each company's documentation, read on 25 December 2026.

## The short way: only the backend, free, for you and a few testers

In the `kothabolo` folder, type `npm run online`. It asks you to log in to Vercel, sends the backend and the four keys, and shows an address for the Android app. You need no GitHub account and no bank card. `backend/.env` stays on your PC.

Know this about Vercel's free Hobby plan:

- It is [for personal, non-commercial use](https://vercel.com/docs/plans/hobby). Before you earn money with KothaBolo, change to a paid plan.
- When the free amount is used up, Vercel pauses the backend.
- Vercel can run several copies of the backend at once. Each copy counts the speed limit for requests alone, and the end time of a live voice call can be missed. The Android app has no live voice, so this matters only for a public website. Use step 2 for that.

I tested the steps with a stand-in for Vercel, and Vercel's own builder accepts the backend. I did not send it to the real Vercel, because that needs your account.

## The complete way: website, backend and Play Store

Go in this order. Each step needs an address from the one before it.

## 1. Put the code on GitHub

Install Git from https://git-scm.com and create a **private** repository on https://github.com. Open a terminal in the `kothabolo` folder. GitHub shows you two lines like these; use your own address:

```
git remote add origin https://github.com/YOUR-NAME/kothabolo.git
git push -u origin main
```

`backend/.env` is not uploaded, because Git ignores it. Check on GitHub that you cannot see that file.

## 2. The backend, on Render

On https://render.com choose **New > Web Service** and your repository.

| Setting | Value |
| --- | --- |
| Language | Python 3 |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/api/v1/health` |
| Instances | 1 |
| Instance type | A paid one that never sleeps |

A [free Render server](https://render.com/docs/free) sleeps after 15 minutes and needs about a minute to wake up. Render says not to use it for a real product. Keep one instance: the backend remembers the end time of each live call, and several copies would each count requests alone.

Add these under **Environment**:

| Name | Value |
| --- | --- |
| `PYTHON_VERSION` | `3.13.5`, or another full version from 3.11 up |
| `ENVIRONMENT` | `production` |
| `CORS_ORIGINS` | The website address from step 3. No `/` at the end |
| `SUPABASE_URL` | Same as on your PC |
| `SUPABASE_PUBLISHABLE_KEY` | Same as on your PC |
| `SUPABASE_SECRET_KEY` | A new secret key, made for the live server |
| `GEMINI_API_KEY` | A new key, made for the live server |

Open `https://YOUR-BACKEND/api/v1/health`. It should say `"status":"ok"`.

## 3. The website, on Vercel

On https://vercel.com choose **Create New > Project** and import the repository. Next to **Root Directory**, click **Edit** and select `apps/web`. Add these environment variables, then click **Deploy**:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | The backend address from step 2, with `https://` and no `/` at the end |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | An address that you read |

These two are built into the website. After changing one, deploy again.

Now put the website address in `CORS_ORIGINS` on Render. With your own domain, list both forms: `https://example.com,https://www.example.com`.

## 4. Supabase for real students

1. **Authentication > URL Configuration:** set **Site URL** to the website address. Add `https://YOUR-WEBSITE/**` and `http://localhost:3000/**` to **Redirect URLs**. Links in emails do not work without this.
2. **[Authentication > SMTP](https://supabase.com/docs/guides/auth/auth-smtp):** connect your own email service. The built-in one sends 2 emails an hour, only to your team.
3. Switch **Confirm email** on if you switched it off.
4. Use the Pro plan, because a free project pauses after a week without use.
5. Optional, "Continue with Google": switch on Google under **Sign In / Providers** and follow [Supabase's guide](https://supabase.com/docs/guides/auth/social-login/auth-google). The button appears on the website by itself. I did not test it.

## 5. Check the live website

- Register with a new email address, confirm it, and reset the password once.
- Have a live voice call on a phone and on a PC. The microphone needs `https://`, which Vercel provides.
- Open `https://YOUR-WEBSITE/setup`. It must say that the page does not exist.
- Read [Google's rules for the free version](ACCOUNTS.md#googles-rules-for-the-free-version). The free limits are shared by all students, so they are enough for a small group, not for a busy website.
- Have someone who knows the law read the privacy and terms pages. They are drafts.

## 6. The Android app

Expo builds the app on its own computers, so you do not need Android Studio.

1. Open `apps/mobile/eas.json` and put your backend address between the quotes after both `EXPO_PUBLIC_API_URL`.
2. Create an account on https://expo.dev. In a terminal in the `kothabolo` folder:

   ```
   npm run setup
   npm install --global eas-cli
   cd apps/mobile
   eas login
   eas build:configure
   eas build --platform android --profile preview
   ```

3. Open the link it shows on your Android phone and install the app. Test everything, the microphone most of all.
4. When it works, create the version for Google Play:

   ```
   eas build --platform android --profile production
   ```

5. In the [Google Play Console](https://play.google.com/console), create the app and upload the `.aab` file. Google asks for a privacy policy address (`https://YOUR-WEBSITE/privacy`), a data safety form, and an address where people can ask for their account to be deleted. Students can delete theirs in the app under **Profile**.

A new personal account must first run a closed test with [at least 12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465). Look for testers early.

The app is called `com.kothabolo.app` inside Google Play. You cannot change this name after publishing. To use another, edit `package` in `apps/mobile/app.json` before the first upload.
