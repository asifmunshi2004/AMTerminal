const express = require("express");
const { startWhatsAppListener, getStatus } = require("./whatsapp");
const { startGmailListener } = require("./gmail");
const { startRuleRefreshLoop } = require("./priorityCheck");

const PORT = process.env.PORT || 8080;
const GMAIL_POLL_INTERVAL_MS = Number(process.env.GMAIL_POLL_INTERVAL_MS || 30000);
const RULES_REFRESH_INTERVAL_MS = Number(process.env.RULES_REFRESH_INTERVAL_MS || 60000);

const app = express();

app.get("/", (req, res) => {
  res.send("AM Terminal listener is running. Visit /qr to scan WhatsApp login, /health for status.");
});

app.get("/health", (req, res) => {
  res.json({ ok: true, whatsapp: getStatus().status });
});

app.get("/qr", (req, res) => {
  const { status, qr } = getStatus();
  if (status === "ready") {
    return res.send("<h2>WhatsApp is already connected.</h2>");
  }
  if (status === "qr_pending" && qr) {
    return res.send(`
      <html><body style="font-family: monospace; text-align:center; padding-top:40px;">
        <h2>Scan with WhatsApp -> Linked Devices</h2>
        <img src="${qr}" width="300" height="300" />
        <p>This page refreshes every 20s while waiting for a scan.</p>
        <script>setTimeout(() => location.reload(), 20000);</script>
      </body></html>
    `);
  }
  res.send(`<h3>WhatsApp status: ${status}. Refresh in a few seconds.</h3>`);
});

app.listen(PORT, () => {
  console.log(`[server] listening on port ${PORT}`);
});

// Kick off both listeners + the priority-rules cache
startRuleRefreshLoop(RULES_REFRESH_INTERVAL_MS);
startWhatsAppListener();
startGmailListener(GMAIL_POLL_INTERVAL_MS);

process.on("unhandledRejection", (err) => {
  console.error("[fatal] unhandled rejection:", err);
});
