# Accounts, keys and costs

You need no keys for Phase 1 or Phase 2. Prices were checked on 25 December 2026.

| Account | Needed for | Cost |
| --- | --- | --- |
| [GitHub](https://github.com) | Backup of the code, now | Free |
| [Supabase](https://supabase.com) | Database and login, Phase 3 | [Free plan](https://supabase.com/pricing): 2 projects, 500 MB each, paused after a week without use. Pro is $25 a month |
| [OpenAI Platform](https://platform.openai.com) | AI tutor, Phase 4 | [Pay for use](https://developers.openai.com/api/docs/pricing). A ChatGPT subscription does not include it |
| [Expo](https://expo.dev) | Android test builds, Phase 5 | Check the current plans before Phase 5 |
| [Google Play Console](https://play.google.com/console) | Publishing the app, Phase 10 | [$25 once](https://support.google.com/googleplay/android-developer/answer/6112435) |

## Voice cost matters for your pricing

At $0.05 a minute for GPT-Live, one 10-minute conversation costs about $0.50. A student who does that every day costs about $15 a month before any other expense. Keep this in mind when you set the free limit and the Pro price in Phase 9. Text conversations are far cheaper.

Before adding money to OpenAI:

- Check that your country is on [OpenAI's supported list](https://help.openai.com/en/articles/5347006-openai-api-supported-countries-and-territories). I could not open that page to check it for you.
- Set a low monthly budget in the OpenAI dashboard, then raise it when you need to.

## Google Play takes time

A new personal developer account must run a closed test with [at least 12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465) before the app can be published. Start looking for testers before Phase 10.

## Where each key goes

All of these go in `backend/.env`. Restart KothaBolo after changing the file.

| Setting | Secret? | Where to find it |
| --- | --- | --- |
| `SUPABASE_URL` | No | Your Supabase project |
| `SUPABASE_PUBLISHABLE_KEY` | No | Supabase: Settings > API Keys. Starts with `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | **Yes** | Same page. Starts with `sb_secret_` |
| `OPENAI_API_KEY` | **Yes** | OpenAI Platform: API keys |

If a secret key is ever shared by mistake, delete it in that dashboard at once and create a new one.
