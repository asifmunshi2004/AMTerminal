const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode");
const { saveMessage } = require("./supabase");
const { checkWhatsAppPriority } = require("./priorityCheck");

let lastQrDataUrl = null;
let connectionStatus = "starting"; // starting | qr_pending | ready | disconnected

function getStatus() {
  return { status: connectionStatus, qr: connectionStatus === "qr_pending" ? lastQrDataUrl : null };
}

function startWhatsAppListener() {
  const client = new Client({
    authStrategy: new LocalAuth({ dataPath: "/app/session-data" }),
    puppeteer: {
      headless: true,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    },
  });

  client.on("qr", async (qr) => {
    connectionStatus = "qr_pending";
    lastQrDataUrl = await qrcode.toDataURL(qr);
    console.log("[whatsapp] scan the QR code at GET /qr on this service to log in");
  });

  client.on("ready", () => {
    connectionStatus = "ready";
    lastQrDataUrl = null;
    console.log("[whatsapp] client ready");
  });

  client.on("disconnected", (reason) => {
    connectionStatus = "disconnected";
    console.warn("[whatsapp] disconnected:", reason);
  });

  client.on("message", async (msg) => {
    try {
      const chat = await msg.getChat();
      const contact = await msg.getContact();

      const senderPhone = contact.number || msg.from.replace("@c.us", "").replace("@g.us", "");
      const senderName = contact.pushname || contact.name || senderPhone;
      const groupName = chat.isGroup ? chat.name : null;

      const { isPriority, matchedRule } = checkWhatsAppPriority({
        senderPhone,
        senderName,
        groupName,
      });

      await saveMessage({
        source: "whatsapp",
        senderId: senderPhone,
        senderName,
        groupName,
        body: msg.body,
        isPriority,
        matchedRule,
        externalId: msg.id._serialized,
        occurredAt: new Date(msg.timestamp * 1000).toISOString(),
      });
    } catch (err) {
      console.error("[whatsapp] failed to process message:", err.message);
    }
  });

  client.initialize();
  return client;
}

module.exports = { startWhatsAppListener, getStatus };
