const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");
const path = require("path");
const { TextDecoder } = require("util");

const MAX_EXTRACTED_CHARACTERS = 50000;

const normalizeText = (text) => {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const extractPDF = async (buffer) => {

  if (!buffer.subarray(0, 5).equals(
    Buffer.from("%PDF-")
  )) {
    throw new Error("Invalid PDF document.");
  }

  const parser = new PDFParse({
    data: new Uint8Array(buffer)
  });

  try {

    const result = await parser.getText();

    return result.text;

  } finally {

    await parser.destroy();

  }
};

const extractDOCX = async (buffer) => {

  if (
    buffer.length < 4 ||
    buffer.readUInt32LE(0) !== 0x04034b50
  ) {
    throw new Error("Invalid DOCX document.");
  }

  const result = await mammoth.extractRawText({
    buffer
  });

  return result.value;
};

const extractTXT = (buffer) => {

  const decoder = new TextDecoder("utf-8", {
    fatal: true
  });

  const text = decoder.decode(buffer);

  if (text.includes("\u0000")) {
    throw new Error("Invalid text document.");
  }

  return text;
};

const extractDocumentText = async (file) => {

  const extension = path
    .extname(file.originalname)
    .toLowerCase();

  let extractedText = "";

  switch (extension) {

    case ".pdf":
      extractedText = await extractPDF(file.buffer);
      break;

    case ".docx":
      extractedText = await extractDOCX(file.buffer);
      break;

    case ".txt":
      extractedText = extractTXT(file.buffer);
      break;

    default:
      throw new Error("Unsupported document format.");
  }

  const cleanText = normalizeText(extractedText);

  if (!cleanText) {
    throw new Error(
      "No readable text found in the document."
    );
  }

  const truncated =
    cleanText.length > MAX_EXTRACTED_CHARACTERS;

  return {
    text: cleanText.slice(
      0,
      MAX_EXTRACTED_CHARACTERS
    ),

    truncated,

    originalCharacterCount: cleanText.length
  };
};

module.exports = {
  extractDocumentText
};