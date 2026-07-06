/**
 * Run this ONCE, locally on your own machine (not on Railway), to get a
 * Gmail refresh token you can then paste into your Railway env vars.
 *
 * Setup before running:
 * 1. Go to console.cloud.google.com -> create a project (or use an existing one)
 * 2. Enable the "Gmail API" under APIs & Services -> Library
 * 3. Go to APIs & Services -> Credentials -> Create Credentials -> OAuth client ID
 *    - Application type: Desktop app
 * 4. Copy the Client ID and Client Secret into a local .env file (see .env.example)
 * 5. Run: npm install && npm run get-gmail-token
 * 6. Open the printed URL, sign in with the Gmail account you want to monitor,
 *    approve access, then paste the code shown back into this terminal.
 */
try {
  require("dotenv").config();
} catch (_) {
  // dotenv not installed - that's fine, just export the vars in your shell instead
}
const { google } = require("googleapis");
const readline = require("readline");

const CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET as environment variables first.");
  process.exit(1);
}

const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, "urn:ietf:wg:oauth:2.0:oob");

const authUrl = oAuth2Client.generateAuthUrl({
  access_type: "offline",
  scope: ["https://www.googleapis.com/auth/gmail.readonly"],
  prompt: "consent",
});

console.log("\n1. Open this URL in your browser and approve access:\n");
console.log(authUrl);
console.log("\n2. Paste the code Google gives you below.\n");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question("Code: ", async (code) => {
  rl.close();
  try {
    const { tokens } = await oAuth2Client.getToken(code.trim());
    console.log("\nSuccess. Add this to your Railway environment variables:\n");
    console.log(`GMAIL_REFRESH_TOKEN=${tokens.refresh_token}`);
  } catch (err) {
    console.error("Failed to exchange code for tokens:", err.message);
  }
});
