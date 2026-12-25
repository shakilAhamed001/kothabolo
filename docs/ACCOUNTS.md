# Accounts, costs, limits and payments

Prices were checked on 25 December 2026. Look at the linked page before you decide something.

| Account | Needed for | Cost |
| --- | --- | --- |
| [Supabase](https://supabase.com) | Database and login | [Free plan](https://supabase.com/pricing), paused after a week without use. Pro is $25 a month |
| [OpenAI Platform](https://platform.openai.com) | The AI tutor | [Pay for use](https://developers.openai.com/api/docs/pricing). A ChatGPT subscription does not include it |
| [GitHub](https://github.com) | Backup of the code, and going online | Free |
| [Render](https://render.com) | The live backend | From $7 a month for a server that never sleeps |
| [Vercel](https://vercel.com/pricing) | The live website | Free Hobby plan, or Pro at $20 a month. Check in their terms whether Hobby allows a business |
| [Expo](https://expo.dev/pricing) | Building the Android app | The free plan includes 15 Android builds |
| [Google Play Console](https://play.google.com/console) | Publishing the Android app | [$25 once](https://support.google.com/googleplay/android-developer/answer/6112435) |

## Where each key goes

All of these go in `backend/.env`. Restart KothaBolo after changing the file.

| Setting | Secret? | Where to find it |
| --- | --- | --- |
| `SUPABASE_URL` | No | Your Supabase project |
| `SUPABASE_PUBLISHABLE_KEY` | No | Supabase: Settings > API Keys. Starts with `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | **Yes** | Same page. Starts with `sb_secret_` |
| `OPENAI_API_KEY` | **Yes** | OpenAI Platform: API keys |

## What OpenAI charges for

| Use | Model | Price |
| --- | --- | --- |
| Typing, corrections, reports | `gpt-6-luna` | $0.10 in and $0.50 out per million tokens |
| Recordings (push to talk, pronunciation) | [`gpt-transcribe`](https://developers.openai.com/api/docs/models/gpt-transcribe) | $0.0045 a minute |
| Live voice | [`gpt-realtime-2.1-mini`](https://developers.openai.com/api/docs/models/gpt-realtime-2.1-mini) | $10 in and $20 out per million audio tokens |

Live voice costs by far the most. I did not measure the cost of a real call. Have a few 5-minute calls, then read the real amount on the usage page of the OpenAI dashboard before you choose prices.

Before adding money to OpenAI:

- Check that your country is on [OpenAI's supported list](https://help.openai.com/en/articles/5347006-openai-api-supported-countries-and-territories). I could not open that page.
- Set a low monthly budget in the OpenAI dashboard.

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
