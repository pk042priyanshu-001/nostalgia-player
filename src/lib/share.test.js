import { describe, expect, it } from "vitest";
import { shareMessage, whatsAppUrl } from "./share";

const url = "https://example.com/?v=abc123";

describe("shareMessage", () => {
  it("includes the song, the artist and the link", () => {
    const message = shareMessage({ title: "Radha Rani Lage", author: "Simpal Kharel", url });
    expect(message).toContain("*Radha Rani Lage*\n_Simpal Kharel_");
    expect(message.endsWith(url)).toBe(true);
  });

  it("leaves out the artist when it isn't known", () => {
    expect(shareMessage({ title: "Lingashtakam", author: "", url })).not.toContain("_");
  });

  it("still reads well before a song title is known", () => {
    const message = shareMessage({ title: "", author: "", url });
    expect(message).toContain("*Bhakti Center*");
    expect(message).not.toContain("undefined");
  });

  it("removes characters that would break WhatsApp's formatting", () => {
    expect(shareMessage({ title: "Om *Namah* _Shivaya_", author: "", url })).toContain("*Om Namah Shivaya*");
  });
});

describe("whatsAppUrl", () => {
  it("keeps emoji, Hindi, line breaks and & intact", () => {
    const message = "🙏 ॐ नमः शिवाय\nRadha & Krishna\nhttps://example.com/?v=1&t=2";
    expect(new URL(whatsAppUrl(message)).searchParams.get("text")).toBe(message);
  });
});
