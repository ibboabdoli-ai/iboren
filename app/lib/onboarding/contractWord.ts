import { zipOfficeFiles } from "../officeZip";

const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function textRun(line: string) {
  return line.split("\t").map((part) => {
    const escaped = part.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `<w:t xml:space="preserve">${escaped}</w:t>`;
  }).join("<w:tab/>");
}

export function signedContractWord(text: string) {
  const lines = text.split(/\r\n|\n|\r/);
  const paragraphs = lines.map((line, index) => {
    if (!line) return "<w:p/>";
    const title = index === 0;
    const heading = title || lines[index - 1] === "";
    const paragraph = heading ? "<w:pPr><w:keepNext/></w:pPr>" : "";
    const style = heading ? `<w:rPr><w:b/><w:sz w:val="${title ? 34 : 26}"/></w:rPr>` : "";
    return `<w:p>${paragraph}<w:r>${style}${textRun(line)}</w:r></w:p>`;
  }).join("");

  const document = `${declaration}
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:body>${paragraphs}
        <w:sectPr><w:pgSz w:w="11906" w:h="16838"/>
          <w:pgMar w:top="1134" w:right="1276" w:bottom="1134" w:left="1276" w:header="567" w:footer="567" w:gutter="0"/>
        </w:sectPr>
      </w:body>
    </w:document>`;

  return new Blob([zipOfficeFiles([
    { name: "[Content_Types].xml", content: `${declaration}
      <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
        <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
        <Override PartName="/word/document.xml" ContentType="${contentType}.main+xml"/>
      </Types>` },
    { name: "_rels/.rels", content: `${declaration}
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
      </Relationships>` },
    { name: "word/document.xml", content: document },
  ])], { type: contentType });
}
