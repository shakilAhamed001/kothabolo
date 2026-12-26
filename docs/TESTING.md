# Testing

## Automatic tests

```
npm run setup
npm run check
```

This checks the code style, the shared files, the backend, the website and the Android app's types.

The tests in `backend/tests/test_features.py` need a Supabase project that holds nothing important, because they create accounts. They are skipped without one, and `npm run check` says how many were skipped. Never use your real project. To run them:

1. Create a second Supabase project, run `database/setup.sql` in it, and switch **Confirm email** off.
2. In a Command Prompt in the `backend` folder, fill in that project's values:

   ```
   set TEST_SUPABASE_URL=https://...
   set TEST_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   set TEST_SUPABASE_SECRET_KEY=sb_secret_...
   .venv\Scripts\python -m pytest
   ```

They use a stand-in for Gemini, so they use nothing up.

## Try it yourself

The stand-in gives fixed answers. Only a test with your own keys shows how good the real tutor is.

1. http://localhost:3000/setup says **Working** for Supabase and Google Gemini.
2. Register and answer the three questions.
3. **Practice > Talk about anything:** type a topic, choose typing, and write "I go to market yesterday". The tutor should correct it.
4. Start a live voice call. Interrupt the tutor, pause, continue, mute, and end the call. The report should match what you said.
5. Use push to talk. Check that the text is what you said.
6. Try the grammar checker, a vocabulary quiz, pronunciation and the daily challenge.
7. **Progress** and **History** should show exactly what you did, and nothing else.
8. Log out, use **Forgot password**, and set a new password.
9. Do the same on an Android phone. Try live voice with the loudspeaker and with earphones, and switch to another app during a call: it should pause.

Look at https://aistudio.google.com/rate-limit before and after, to learn how much of the free limit you used.

## Example requests

http://localhost:8000/docs lists every endpoint while KothaBolo runs. Most need a login, sent as `Authorization: Bearer <token>`, where the token is the Supabase access token.

```
GET /api/v1/health
→ {"status": "ok", "service": "KothaBolo API", "version": "1.3.0"}
```

Every error has the same shape:

```
{"error": {"code": "not_logged_in", "message": "...", "fields": []}}
```
