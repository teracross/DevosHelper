import { JSDOM } from "jsdom";

const DIVIDER = "---- Devos ----";
const PASSAGE_SECTIONS = ["wisdom", "new-testament", "old-testament"];

export function formatDevotional(html: string, websiteUrl: string, date: string): string {
  const doc = new JSDOM(html).window.document;
  const title = doc.querySelector("main article h1")?.textContent?.trim();
  if (!title) {
    throw new Error("Unable to find the devotional title");
  }

  const passages = PASSAGE_SECTIONS.map((section) => {
    const reference = doc.querySelector(`#${section} + p`)?.textContent?.trim();
    if (!reference) {
      throw new Error(`Unable to find the passage reference for ${section}`);
    }
    return reference;
  });

  let body = `date: ${date}\nbody:\n${websiteUrl} - ${title}\n`;
  for (const passage of passages) {
    body += `-\n\n\n${passage}\n\n${DIVIDER}\n`;
  }
  return body + "-";
}
