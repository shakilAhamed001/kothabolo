# Database

- `setup.sql`: everything in one file. Paste it into the Supabase SQL Editor once. Do not edit it, because `npm run sync` creates it from the files below.
- `migrations/0001_tables.sql`: the 14 tables.
- `migrations/0002_security.sql`: the privacy rules (Row Level Security). Students can read only their own rows, and only the backend can write.
- `migrations/0003_content.sql`: the starting words and daily challenges.

To change a database that is already running, add a new numbered file such as `0004_your_change.sql` and run only that file in the SQL Editor. Then run `npm run sync` so that new databases get it too.
