const { google } = require("googleapis");
const { saveMessage } = require("./supabase");
const { checkEmailPriority } = require("./priorityCheck");

function getOAuthClient() {
  const oAuth2Client = new google.auth.OAuth2(
    process.env.GMAIL_CLIENT_ID,
    process.env.GMAIL_CLIENT_SECRET
  );
  oAuth2Client.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN });
  return oAuth2Client;
}

function decodeHeader(headers, name) {
  const header = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return header ? header.value : "";
}

function parseSender(fromHeader) {
  // "Jane Doe <jane@acme.com>" -> { name: "Jane Doe", email: "jane@acme.com" }
  const match = fromHeader.match(/^(.*?)\s*<(.+)>$/);
  if (match) {
    return { name: match[1].replace(/"/g, "").trim(), email: match[2].trim().toLowerCase() };
  }
  return { name: fromHeader, email: fromHeader.toLowerCase() };
}

function extractBody(payload) {
  // Prefer the plain-text part; fall back to snippet-level content.
  function findPart(part) {
    if (!part) return null;
    if (part.mimeType === "text/plain" && part.body?.data) return part.body.data;
    if (part.parts) {
      for (const sub of part.parts) {
        const found = findPart(sub);
        if (found) return found;
      }
    }
    return null;
  }
  const data = findPart(payload) || payload.body?.data;
  if (!data) return "";
  return Buffer.from(data, "base64").toString("utf-8").slice(0, 2000); // cap length
}

let lastCheckedMs = Date.now() - 5 * 60 * 1000; // on boot, look back 5 minutes

async function pollGmailOnce() {
  const auth = getOAuthClient();
  const gmail = google.gmail({ version: "v1", auth });

  const afterSeconds = Math.floor(lastCheckedMs / 1000);
  const query = `in:inbox after:${afterSeconds}`;

  const list = await gmail.users.messages.list({
    userId: "me",
    q: query,
    maxResults: 25,
  });

  const messages = list.data.messages || [];
  if (messages.length === 0) return;

  // Process oldest-first so occurred_at ordering looks right in the feed
  for (const m of messages.reverse()) {
    const full = await gmail.users.messages.get({
      userId: "me",
      id: m.id,
      format: "full",
    });

    const headers = full.data.payload.headers || [];
    const fromHeader = decodeHeader(headers, "From");
    const subject = decodeHeader(headers, "Subject");
    const { name: senderName, email: senderEmail } = parseSender(fromHeader);
    const body = extractBody(full.data.payload) || full.data.snippet || "";
    const internalDate = Number(full.data.internalDate); // ms epoch

    const { isPriority, matchedRule } = checkEmailPriority({ senderEmail, senderName });

    await saveMessage({
      source: "email",
      senderId: senderEmail,
      senderName,
      subject,
      body,
      isPriority,
      matchedRule,
      externalId: m.id,
      occurredAt: new Date(internalDate).toISOString(),
    });

    lastCheckedMs = Math.max(lastCheckedMs, internalDate);
  }
}

function startGmailListener(intervalMs) {
  console.log("[gmail] polling every", intervalMs, "ms");
  pollGmailOnce().catch((err) => console.error("[gmail] poll error:", err.message));
  setInterval(() => {
    pollGmailOnce().catch((err) => console.error("[gmail] poll error:", err.message));
  }, intervalMs);
}

module.exports = { startGmailListener };
