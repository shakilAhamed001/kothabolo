# Accounts, costs, limits and payments

Prices were checked on 25 December 2026. Look at the linked page before you decide something.

| Account | Needed for | Cost |
| --- | --- | --- |
| [Supabase](https://supabase.com) | Database and login | [Free plan](https://supabase.com/pricing), paused after a week without use. Pro is $25 a month |
| [Google AI Studio](https://aistudio.google.com) | The AI tutor (Gemini) | [Free](https://aistudio.google.com/docs/pricing) within daily limits. No bank card |
| [GitHub](https://github.com) | Backup of the code, and going online | Free |
| [Render](https://render.com) | The live backend | From $7 a month for a server that never sleeps |
| [Vercel](https://vercel.com/pricing) | The backend for the app, and the live website | Free Hobby plan for personal use. A business needs Pro at $20 a month |
| [Expo](https://expo.dev/pricing) | Building the Android app | The free plan includes 15 Android builds |
| [Google Play Console](https://play.google.com/console) | Publishing the Android app | [$25 once](https://support.google.com/googleplay/android-developer/answer/6112435) |

## Where each key goes

All of these go in `backend/.env`. Restart KothaBolo after changing the file.

| Setting | Secret? | Where to find it |
| --- | --- | --- |
| `SUPABASE_URL` | No | Your Supabase project |
| `SUPABASE_PUBLISHABLE_KEY` | No | Supabase: Settings > API Keys. Starts with `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | **Yes** | Same page. Starts with `sb_secret_` |
| `GEMINI_API_KEY` | **Yes** | https://aistudio.google.com/apikey. Starts with `AIza` or `AQ.` |

## Using KothaBolo on your own PC costs nothing

Supabase and Gemini both have a free plan that needs no bank card. As long as you do not switch on billing in Google, Google cannot charge you. When a free limit is reached, the tutor stops and says so.

Putting KothaBolo online for other people is different: see [DEPLOYMENT.md](DEPLOYMENT.md) for what that costs.

## Google's free limits

Google counts these for your whole project, so all students share them. The day starts again at midnight in California, which is 13:00 or 14:00 in Bangladesh.

| Use | Models | Free limit |
| --- | --- | --- |
| Typing, corrections, reports | `gemini-3.5-flash-lite`, then `gemini-helium`, then `gemini-3.1-flash-lite` | Not published. See yours at https://aistudio.google.com/rate-limit |
| Recordings | `gemini-transcribe-1`, then `gemini-3.5-transcribe` | 300 a day for the first one |
| Live voice | `gemini-4-live` | 65,000 tokens a minute, no daily number |

Read on 25 December 2026 from [Google's page about limits](https://aistudio.google.com/docs/rate-limits). Google can change them. When one model is used up, KothaBolo tries the next one. The models can be changed in `backend/.env`.

## Google's rules for the free version

From the [Gemini API terms](https://ai.google.dev/gemini-api/terms):

- **Only for adults.** A service that uses Gemini may not be aimed at people under 18, or be likely to reach them. That is why people must confirm that they are 18 or older. This holds for the paid version too. If you want to teach school students, you need another AI service.
- **Google may use what students say** to improve its products, and people may read it. The privacy page and the talk screens tell students. With billing switched on, Google does not use it that way, but then you pay.
- **Not for people in the European Economic Area, Switzerland or the United Kingdom**, unless you switch on billing.

I am not a lawyer. Read the terms yourself before you invite other people.

## Daily limits

The backend counts these for each student, and they start again at midnight in Bangladesh.

| Plan | Messages | Live voice | Checks and spoken exercises |
| --- | --- | --- | --- |
| Free | 40 | 5 minutes | 15 |
| Pro | 300 | 30 minutes | 100 |
| Premium | 1,000 | 60 minutes | 300 |

These are starting values, not advice. To change them, edit `plans` in `contracts/practice.json` and `LIMITS` in `backend/app/services/plans.py`. Then run `npm run sync` and `npm run check`, which fails if the two differ.

## Payments are not built

KothaBolo has plans and limits, but nobody can pay yet. The plan page says so. Taking payments needs a business account in your name, so I left it out instead of faking it.

What I found for Bangladesh:

- **Website:** Stripe does not support businesses in Bangladesh. [SSLCommerz](https://sslcommerz.com) accepts Visa, Mastercard, bKash, Nagad and Rocket. Its listed price was ৳25,500 to set up and 2.5% of each payment (3.5% for American Express).
- **Android app:** Google Play supports sellers in Bangladesh. A subscription sold inside the app must use Google Play Billing.

When you have the merchant account, ask your AI helper to connect it. The payment company's confirmation must reach the backend, and only the backend may change a plan.

Until then you can give someone a plan by hand, for example a tester. In the Supabase SQL Editor, change the email and run:

```sql
update public.subscriptions
set plan = 'pro', current_period_end = now() + interval '30 days', updated_at = now()
where user_id = (select id from auth.users where email = 'student@example.com');
```
