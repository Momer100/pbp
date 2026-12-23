import { phone } from "./data";

// Parse one explicitly selected contact locally. Never retain the clipboard contents.
export function readContact(raw: string, file = false) {
  const text = raw
    .replace(/\r\n?/g, "\n")
    .replace(/^\uFEFF/, "")
    .trim();
  const cards = text.match(/^BEGIN:VCARD$/gim)?.length || 0;
  if (cards > 1 || (file && !cards))
    throw Error("Choose one contact at a time.");
  let name = "",
    numbers: string[] = [];
  if (cards) {
    const lines = text.replace(/\n[ \t]/g, "").split("\n");
    const fields = (key: string) =>
      lines
        .filter((line) =>
          new RegExp("^(?:item\\d+\\.)?" + key + "[;:]", "i").test(line),
        )
        .map((line) => line.slice(line.indexOf(":") + 1).trim());
    name =
      fields("FN")[0] ||
      fields("N")[0]?.split(";").slice(0, 2).reverse().join(" ").trim() ||
      "";
    numbers = fields("TEL").map((n) => n.replace(/^tel:/i, ""));
  } else {
    for (const line of text.split("\n")) {
      const cleaned = line
        .replace(/^\s*(?:mobile|phone|tel|work|home|name|cell)\s*[:：]\s*/i, "")
        .trim();
      const match = cleaned.match(/\+?\d[\d .()\u00a0-]{5,}\d/);
      if (match) numbers.push(match[0]);
      const label = cleaned
        .replace(match?.[0] || "", "")
        .replace(/^[\s,:–-]+|[\s,:–-]+$/g, "")
        .trim();
      if (
        !name &&
        /^[\p{L} .’'-]{1,70}$/u.test(label) &&
        !/^(mobile|phone|work|home|tel)$/i.test(label)
      )
        name = label;
    }
  }
  const valid = [
    ...new Set(numbers.map((n) => phone(n.trim(), "353")).filter(Boolean)),
  ];
  if (!valid.length)
    throw Error("Copy an Irish or UK phone number, or enter it below.");
  return { name, numbers: valid };
}
