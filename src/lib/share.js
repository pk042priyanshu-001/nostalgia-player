/** WhatsApp treats * _ ~ ` as formatting, so drop them from song names. */
function plain(text) {
  return (text || "").replace(/[*_~`]/g, " ").replace(/\s+/g, " ").trim();
}

/** The message people receive. *Stars* are bold and _underscores_ italic in WhatsApp. */
export function shareMessage({ title, author, url }) {
  const song = plain(title);
  const artist = plain(author);

  return [
    song ? `🙏 *${song}*` : "🙏 *Bhakti Center*",
    ...(song && artist ? [`_${artist}_`] : []),
    "",
    song
      ? "I'm listening to this beautiful bhajan and thought of you. Close your eyes, press play and feel the peace. ✨"
      : "I found this peaceful place to listen to bhajans and thought of you. Close your eyes, press play and feel the peace. ✨",
    "",
    "🎧 Listen here:",
    url,
  ].join("\n");
}

/**
 * Opens WhatsApp (the app on phones, WhatsApp Web or desktop on computers)
 * with the message typed in; the sender then picks who to send it to.
 *
 * Not the shorter wa.me link: its redirect turns emoji into "�".
 */
export function whatsAppUrl(message) {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}
