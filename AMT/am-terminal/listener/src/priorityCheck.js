const { fetchPriorityRules } = require("./supabase");

let cachedRules = [];

async function refreshRules() {
  cachedRules = await fetchPriorityRules();
  console.log(`[rules] loaded ${cachedRules.length} active priority rule(s)`);
}

function startRuleRefreshLoop(intervalMs) {
  refreshRules();
  setInterval(refreshRules, intervalMs);
}

function normalizePhone(phone) {
  return (phone || "").replace(/[^\d]/g, "");
}

/**
 * Decide whether a WhatsApp message is a priority.
 * candidate: { senderPhone, senderName, groupName }
 */
function checkWhatsAppPriority(candidate) {
  for (const rule of cachedRules) {
    const value = rule.value.toLowerCase();

    if (rule.rule_type === "phone" && candidate.senderPhone) {
      if (normalizePhone(candidate.senderPhone).endsWith(normalizePhone(rule.value))) {
        return { isPriority: true, matchedRule: rule.label || `phone: ${rule.value}` };
      }
    }
    if (rule.rule_type === "contact_name" && candidate.senderName) {
      if (candidate.senderName.toLowerCase().includes(value)) {
        return { isPriority: true, matchedRule: rule.label || `contact: ${rule.value}` };
      }
    }
    if (rule.rule_type === "whatsapp_group" && candidate.groupName) {
      if (candidate.groupName.toLowerCase().includes(value)) {
        return { isPriority: true, matchedRule: rule.label || `group: ${rule.value}` };
      }
    }
  }
  return { isPriority: false, matchedRule: null };
}

/**
 * Decide whether an email is a priority.
 * candidate: { senderEmail, senderName }
 */
function checkEmailPriority(candidate) {
  const email = (candidate.senderEmail || "").toLowerCase();
  const domain = email.split("@")[1] || "";

  for (const rule of cachedRules) {
    const value = rule.value.toLowerCase();

    if (rule.rule_type === "email_address" && email === value) {
      return { isPriority: true, matchedRule: rule.label || `sender: ${rule.value}` };
    }
    if (rule.rule_type === "email_domain" && domain === value) {
      return { isPriority: true, matchedRule: rule.label || `domain: ${rule.value}` };
    }
    if (rule.rule_type === "contact_name" && candidate.senderName) {
      if (candidate.senderName.toLowerCase().includes(value)) {
        return { isPriority: true, matchedRule: rule.label || `contact: ${rule.value}` };
      }
    }
  }
  return { isPriority: false, matchedRule: null };
}

module.exports = { startRuleRefreshLoop, checkWhatsAppPriority, checkEmailPriority };
