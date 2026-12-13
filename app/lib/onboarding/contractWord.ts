import { zipOfficeFiles } from "../officeZip";
import type { ContractDownload, ContractSignature } from "./model";

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const relationships = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packageRelationships = "http://schemas.openxmlformats.org/package/2006/relationships";
const burgundy = "6B2737";
const contractHeadings = new Set([
  "Parter", "Anställningsform och period", "Arbetsuppgifter och arbetsplats", "Uppdrag och arbetstid",
  "Lön och semester", "Utrustning och material", "Sekretess och kunders integritet",
  "Övriga anställningsvillkor", "Elektronisk underskrift", "Elektroniska underskrifter",
]);

function textRun(value: string) {
  return value.split("\t").map((part) => {
    const escaped = part.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<w:t xml:space="preserve">${escaped}</w:t>`;
  }).join("<w:tab/>");
}

function paragraph(value: string, style = "Normal") {
  return `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr><w:r>${textRun(value)}</w:r></w:p>`;
}

function signatureCell(label: string, signature: ContractSignature | null, role?: string | null) {
  const signedLines = signature
    ? paragraph(signature.name, "SignerName") +
      (role !== undefined ? paragraph(role ? "Befattning: " + role : "Befattning ej registrerad", "Meta") : "") +
      paragraph("Elektroniskt undertecknat", "Meta") +
      paragraph(signature.recordedAt.replace("T", " ").replace(/(?:Z|\+00(?::00)?)$/, "") + " UTC", "Meta")
    : `<w:p><w:pPr>
       <w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="BDAFA9"/></w:pBdr>
       <w:spacing w:before="870" w:after="80"/></w:pPr></w:p>` +
      paragraph("Elektronisk underskrift ej registrerad", "Meta");
  return `<w:tc><w:tcPr><w:tcW w:w="4790" w:type="dxa"/><w:shd w:fill="F7F1EC"/><w:vAlign w:val="top"/></w:tcPr>
    ${paragraph(label, "SignatureLabel")}${signedLines}</w:tc>`;
}

const logo = `<w:p><w:pPr><w:keepNext/><w:spacing w:after="220"/></w:pPr><w:r><w:drawing>
  <wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="2440000" cy="410056"/>
    <wp:docPr id="1" name="Iboren" descr="Iborens logotyp"/>
    <wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>
    <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
      <pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Iboren"/><pic:cNvPicPr/></pic:nvPicPr>
        <pic:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
        <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2440000" cy="410056"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>
      </pic:pic>
    </a:graphicData></a:graphic>
  </wp:inline></w:drawing></w:r></w:p>`;

const styles = `${xml}<w:styles xmlns:w="${word}">
  <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
    <w:color w:val="242122"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="sv-SE"/>
  </w:rPr></w:rPrDefault></w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/>
    <w:pPr><w:widowControl/><w:spacing w:after="100" w:line="270" w:lineRule="auto"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:keepNext/><w:spacing w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="${burgundy}"/><w:sz w:val="44"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:keepNext/><w:spacing w:before="205" w:after="72"/><w:outlineLvl w:val="0"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="${burgundy}"/><w:sz w:val="27"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Meta"><w:name w:val="Avtalsinformation"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:after="58"/></w:pPr><w:rPr><w:color w:val="534B4D"/><w:sz w:val="18"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="SignatureLabel"><w:name w:val="Underskriftspart"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:keepNext/><w:spacing w:after="120"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="${burgundy}"/><w:sz w:val="24"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="SignerName"><w:name w:val="Undertecknare"/><w:basedOn w:val="Normal"/>
    <w:pPr><w:keepNext/><w:spacing w:after="55"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Checksum"><w:name w:val="Kontrollsumma"/><w:basedOn w:val="Meta"/>
    <w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="17"/></w:rPr></w:style>
</w:styles>`;

export function signedContractWord(contract: ContractDownload, logoImage: Uint8Array) {
  const [title, ...lines] = contract.body.split(/\r\n|\n|\r/);
  const versionLabel = "Avtalsversion " + contract.version +
    (contract.employerSignature ? ", undertecknat av båda parter" : "");
  const body = lines.map((line, index) => {
    if (line) return paragraph(line, contractHeadings.has(line) ? "Heading1" : "Normal");
    const next = lines[index + 1];
    return index > 0 && next && !contractHeadings.has(next) ? '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr></w:p>' : "";
  }).join("");
  const signatures = `<w:tbl><w:tblPr>
    <w:tblW w:w="9580" w:type="dxa"/>
    <w:tblBorders><w:top w:val="single" w:sz="8" w:color="D4A574"/><w:left w:val="single" w:sz="4" w:color="DBCDC6"/>
      <w:bottom w:val="single" w:sz="4" w:color="DBCDC6"/><w:right w:val="single" w:sz="4" w:color="DBCDC6"/>
      <w:insideV w:val="single" w:sz="4" w:color="DBCDC6"/></w:tblBorders>
    <w:tblLayout w:type="fixed"/>
    <w:tblCellMar><w:top w:w="210" w:type="dxa"/><w:left w:w="235" w:type="dxa"/>
      <w:bottom w:w="200" w:type="dxa"/><w:right w:w="235" w:type="dxa"/></w:tblCellMar>
    </w:tblPr><w:tblGrid><w:gridCol w:w="4790"/><w:gridCol w:w="4790"/></w:tblGrid>
    <w:tr><w:trPr><w:cantSplit/></w:trPr>
      ${signatureCell("För Iboren", contract.employerSignature, contract.employerSignature?.role ?? null)}
      ${signatureCell("Arbetstagaren", contract.employeeSignature)}
    </w:tr></w:tbl>`;
  const document = `${xml}<w:document xmlns:w="${word}" xmlns:r="${relationships}"
    xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
    xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
    xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
    <w:body>${logo}${paragraph(title, "Title")}${paragraph(versionLabel, "Meta")}${body}
      ${paragraph("Underskrifter", "Heading1")}${signatures}
      <w:p><w:pPr><w:spacing w:before="200"/></w:pPr></w:p>
      ${paragraph("Dokumentets SHA-256", "Meta")}${paragraph(contract.digest, "Checksum")}
      <w:sectPr><w:pgSz w:w="11906" w:h="16838"/>
        <w:pgMar w:top="1080" w:right="1163" w:bottom="1080" w:left="1163" w:header="540" w:footer="540" w:gutter="0"/></w:sectPr>
    </w:body>
  </w:document>`;

  return new Blob([zipOfficeFiles([
    { name: "[Content_Types].xml", content: `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="png" ContentType="image/png"/>
      <Override PartName="/word/document.xml" ContentType="${mime}.main+xml"/>
      <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
    </Types>` },
    { name: "_rels/.rels", content: `${xml}<Relationships xmlns="${packageRelationships}">
      <Relationship Id="rId1" Type="${relationships}/officeDocument" Target="word/document.xml"/>
    </Relationships>` },
    { name: "word/_rels/document.xml.rels", content: `${xml}<Relationships xmlns="${packageRelationships}">
      <Relationship Id="rId1" Type="${relationships}/styles" Target="styles.xml"/>
      <Relationship Id="rId2" Type="${relationships}/image" Target="media/iboren.png"/>
    </Relationships>` },
    { name: "word/document.xml", content: document },
    { name: "word/styles.xml", content: styles },
    { name: "word/media/iboren.png", content: logoImage },
  ])], { type: mime });
}
