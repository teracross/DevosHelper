import spacetime from "spacetime";
import fs from "fs";
import { formatDevotional } from "./parser.js";

const today = spacetime.today();
const dayOfYear = today.dayOfYear();
const websiteUrl = `https://bible.alpha.org/en/classic/${dayOfYear}/index.html`;
console.debug("current day of the year: " + dayOfYear);
console.debug("The website for the page is: " + websiteUrl);

const response = await fetch(websiteUrl);
if (!response.ok) {
  throw new Error(`Failed to fetch ${websiteUrl}: HTTP ${response.status}`);
}

let bodyText: string;
try {
  const html = await response.text();
  if (!html.trim()) {
    throw new Error("Response body is empty");
  }
  const date = `${today.month() + 1}/${today.date()}/${today.year()}`;
  bodyText = formatDevotional(html, websiteUrl, date);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to parse devotional from ${websiteUrl}: ${message}`);
  throw error;
}
fs.writeFileSync("output.txt", bodyText, "utf8");
console.log("File written successfully");
