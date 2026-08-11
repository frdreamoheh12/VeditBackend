/**
 * Sends a formatted embed to the Discord webhook configured in .env.
 * Fails silently (logs only) so a webhook outage never blocks an application.
 */
async function sendDiscordNotification({ applicationId, type, name, discordUsername, email, courseOrService, date }) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url || url.includes('XXXXXXXX')) {
    console.warn('[discordWebhook] DISCORD_WEBHOOK_URL not configured — skipping notification.');
    return;
  }

  const typeColors = { 'Service Request': 0x7c3aed, 'Class Application': 0xa855f7, 'Team Application': 0xe879f9 };

  const payload = {
    username: 'Vedit Applications',
    embeds: [{
      title: `New ${type}`,
      color: typeColors[type] || 0x7c3aed,
      fields: [
        { name: 'Application ID', value: applicationId, inline: true },
        { name: 'Type', value: type, inline: true },
        { name: 'Name', value: name || 'N/A', inline: true },
        { name: 'Discord Username', value: discordUsername || 'N/A', inline: true },
        { name: 'Email', value: email || 'N/A', inline: true },
        { name: 'Course / Service', value: courseOrService || 'N/A', inline: true },
        { name: 'Date', value: date || new Date().toISOString(), inline: false },
      ],
      timestamp: new Date().toISOString(),
    }],
  };

  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('[discordWebhook] Failed to send notification:', err.message);
  }
}

module.exports = { sendDiscordNotification };
