import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "../officeZip" && context.parentURL?.endsWith("/contractWord.ts")) {
      return nextResolve("../officeZip.ts", context);
    }
    return nextResolve(specifier, context);
  },
});
const { signedContractWord } = await import("../app/lib/onboarding/contractWord.ts");
hook.deregister();

function storedZipParts(bytes) {
  const parts = new Map();
  let offset = 0;
  while (bytes.readUInt32LE(offset) === 0x04034b50) {
    assert.equal(bytes.readUInt16LE(offset + 8), 0);
    const size = bytes.readUInt32LE(offset + 18);
    const nameSize = bytes.readUInt16LE(offset + 26);
    const extraSize = bytes.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const contentStart = nameStart + nameSize + extraSize;
    parts.set(bytes.toString("utf8", nameStart, nameStart + nameSize), bytes.toString("utf8", contentStart, contentStart + size));
    offset = contentStart + size;
  }
  assert.equal(bytes.readUInt32LE(offset), 0x02014b50);
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  return parts;
}

const employeeSignedText = "Anställningsavtal\n\nArbetsuppgifter\n  Städning & <service>\tابتکار 🙂\n\n" +
  "Underskrift\nNamn: Testperson Exempel\nUndertecknat (UTC): 2026-12-01T10:00:00Z\n" +
  "Avtalsversion: 2\nDokumentets SHA-256: " + "a".repeat(64) + "\n";
const employerSignature = "\nArbetsgivarens underskrift\nNamn: Testchef Exempel\nUndertecknat (UTC): 2026-12-01T10:15:00Z\n";

async function assertWordKeepsOriginalText(text) {
  const word = signedContractWord(text);
  assert.equal(word.type, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  const parts = storedZipParts(Buffer.from(await word.arrayBuffer()));
  assert.match(parts.get("[Content_Types].xml"), /wordprocessingml\.document\.main\+xml/);
  assert.match(parts.get("_rels/.rels"), /Target="word\/document\.xml"/);
  const document = parts.get("word/document.xml");
  assert.match(document, /Städning &amp; &lt;service&gt;/);
  const decoded = [...document.matchAll(/<w:p\/>|<w:p>(.*?)<\/w:p>/g)]
    .map(([, paragraph]) => (paragraph ?? "")
      .replace(/<w:tab\/>/g, "\t").replace(/<[^>]+>/g, "")
      .replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&"))
    .join("\n");
  assert.equal(decoded, text);
}

test("historical signed contracts download as Word with every original line", async () => {
  await assertWordKeepsOriginalText(employeeSignedText);
});

test("new signed contracts download as Word with both signatures and timestamps", async () => {
  await assertWordKeepsOriginalText(employeeSignedText + employerSignature);
});
