// "npm run dev" starts the backend and the website.
// "npm run dev:mobile" starts the backend and the Android app.
import { startKothaBolo } from "./servers.mjs";

await startKothaBolo(process.argv[2]);
