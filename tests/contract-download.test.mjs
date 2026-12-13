import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
    parts.set(bytes.toString("utf8", nameStart, nameStart + nameSize), bytes.subarray(contentStart, contentStart + size));
    offset = contentStart + size;
  }
  assert.equal(bytes.readUInt32LE(offset), 0x02014b50);
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  return parts;
}

const logo = await readFile(new URL("../public/brand/iboren-contract-logo.png", import.meta.url));
const oldContract = {
  version: 2,
  body: "Anställningsavtal\n\nParter\nIboren\n\nArbetsuppgifter och arbetsplats\n  Städning & <service>\tابتکار 🙂",
  digest: "a".repeat(64),
  employeeSignature: { name: "Testperson Exempel", recordedAt: "2026-12-01T10:00:00Z" },
  employerSignature: null,
};

async function assertBrandedWord(contract) {
  const result = signedContractWord(contract, logo);
  assert.equal(result.type, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  const parts = storedZipParts(Buffer.from(await result.arrayBuffer()));
  assert.match(parts.get("[Content_Types].xml").toString(), /wordprocessingml\.document\.main\+xml/);
  assert.match(parts.get("_rels/.rels").toString(), /Target="word\/document.xml"/);
  assert.match(parts.get("word/_rels/document.xml.rels").toString(), /Id="rId2"[^>]+Target="media\/iboren.png"/);
  assert.deepEqual(parts.get("word/media/iboren.png"), logo);
  assert.match(parts.get("word/styles.xml").toString(), /w:styleId="Heading1"/);
  const document = parts.get("word/document.xml").toString();
  assert.match(document, /<a:blip r:embed="rId2"\/>/);
  assert.match(document, /<w:tblGrid><w:gridCol[^>]+\/><w:gridCol[^>]+\/><\/w:tblGrid>/);
  assert.match(document, /Städning &amp; &lt;service&gt;/);
  const paragraphs = [...document.matchAll(/<w:p>(.*?)<\/w:p>/gs)]
    .map(([, runs]) => [...runs.matchAll(/<w:tab\/>|<w:t xml:space="preserve">(.*?)<\/w:t>/gs)]
      .map(([tag, value]) => tag === "<w:tab/>" ? "\t" : value
        .replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&")).join(""))
    .filter(Boolean);
  const [title, ...body] = contract.body.split("\n").filter(Boolean);
  const versionLabel = "Avtalsversion " + contract.version + (contract.employerSignature ? ", undertecknat av båda parter" : "");
  assert.deepEqual(paragraphs.slice(0, body.length + 2), [title, versionLabel, ...body]);
  assert.ok(paragraphs.includes(contract.digest));
  assert.ok(paragraphs.includes(contract.employeeSignature.name));
  assert.ok(paragraphs.includes("2026-12-01 10:00:00 UTC"));
  return paragraphs;
}

test("historical contracts get a branded Word file with the recorded signature and an empty employer block", async () => {
  const paragraphs = await assertBrandedWord(oldContract);
  assert.ok(paragraphs.includes("Elektronisk underskrift ej registrerad"));
});

test("new signed contracts download as branded Word with both signatures, timestamps and the employer title", async () => {
  const employerSignature = { name: "Testchef Exempel", role: "Företagsägare", recordedAt: "2026-12-01T10:15:00Z" };
  const paragraphs = await assertBrandedWord({ ...oldContract, employerSignature });
  assert.ok(paragraphs.includes(employerSignature.name));
  assert.ok(paragraphs.includes("Befattning: Företagsägare"));
  assert.ok(paragraphs.includes("2026-12-01 10:15:00 UTC"));
  assert.ok(!paragraphs.includes("Elektronisk underskrift ej registrerad"));
});
