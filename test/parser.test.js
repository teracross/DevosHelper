import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { formatDevotional } from "../dist/parser.js";

const html = `
  <main><article>
    <h1>Example title</h1>
    <div><h2 id="wisdom"><span>Wisdom</span></h2><p>First 1:1</p></div>
    <div><h2 id="new-testament">New Testament</h2><p>Second 2:2</p></div>
    <div><h2 id="old-testament">Old Testament</h2><p>Third 3:3</p></div>
    <p>Unrelated text</p>
  </article></main>
`;
const url = "https://example.test/1/index.html";

test("formats the current page structure as the existing template", () => {
  assert.equal(formatDevotional(html, url, "1/1/2026"),
    `date: 1/1/2026\nbody:\n${url} - Example title\n` +
    "-\n\n\nFirst 1:1\n\n---- Devos ----\n" +
    "-\n\n\nSecond 2:2\n\n---- Devos ----\n" +
    "-\n\n\nThird 3:3\n\n---- Devos ----\n-");
});

test("rejects a missing title or passage instead of producing an incomplete template", () => {
  assert.throws(() => formatDevotional(html.replace("<h1>Example title</h1>", ""), url, "1/1/2026"), /title/);
  for (const section of ["wisdom", "new-testament", "old-testament"]) {
    assert.throws(() => formatDevotional(html.replace(`id="${section}"`, ""), url, "1/1/2026"), new RegExp(section));
  }
  assert.throws(() => formatDevotional(html.replace("<p>Third 3:3</p>", "<p> </p>"), url, "1/1/2026"), /old-testament/);
});

test("the command writes a template and fails without overwriting it on bad responses", () => {
  const dir = mkdtempSync(join(tmpdir(), "devoshelper-test-"));
  const entrypoint = new URL("../dist/fileReader.js", import.meta.url).href;
  const run = (response) => spawnSync(process.execPath, [
    "--input-type=module", "-e",
    `globalThis.fetch = async () => ${response}; await import(${JSON.stringify(entrypoint)});`,
  ], { cwd: dir, encoding: "utf8" });

  try {
    const success = run(`new Response(${JSON.stringify(html)})`);
    assert.equal(success.status, 0, success.stderr);
    const output = readFileSync(join(dir, "output.txt"), "utf8");
    assert.match(output, /Example title/);
    assert.match(output, /Third 3:3/);

    for (const { response, loggedError } of [
      { response: "new Response('', { status: 500 })" },
      { response: "new Response('')", loggedError: /Failed to parse devotional.*Response body is empty/ },
      { response: "new Response('<html></html>')", loggedError: /Failed to parse devotional.*devotional title/ },
      { response: "Promise.reject(new Error('network failure'))" },
    ]) {
      writeFileSync(join(dir, "output.txt"), "previous output");
      const failure = run(response);
      assert.notEqual(failure.status, 0);
      assert.equal(readFileSync(join(dir, "output.txt"), "utf8"), "previous output");
      if (loggedError) {
        assert.match(failure.stderr, loggedError);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
