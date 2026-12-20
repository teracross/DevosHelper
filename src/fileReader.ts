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

const html = await response.text();
const date = `${today.month() + 1}/${today.date()}/${today.year()}`;
const bodyText = formatDevotional(html, websiteUrl, date);
fs.writeFileSync("output.txt", bodyText, "utf8");
console.log("File written successfully");
