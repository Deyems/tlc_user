import { initBotId } from "botid/client/core";

// Vercel BotID: invisible bot detection for the form's server actions, which
// are POSTs to /register. Verified server-side by isBot() in lib/protection.ts.
// Does nothing in development.
initBotId({
  protect: [{ path: "/register", method: "POST" }],
});
