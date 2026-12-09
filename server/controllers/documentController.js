const {
  extractDocumentText
} = require("../services/documentService");

const extractDocument = async (req, res) => {

  try {

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a document."
      });
    }

    const result = await extractDocumentText(
      req.file
    );

    const extractedText = result.text;

    const characterCount = extractedText.length;

    const wordCount = extractedText.trim()
      ? extractedText.trim().split(/\s+/).length
      : 0;

    return res.status(200).json({

      success: true,

      message: "Text extracted successfully.",

      fileName: req.file.originalname,

      fileSize: req.file.size,

      fileType: req.file.mimetype,

      extractedText,

      characterCount,

      wordCount,

      originalCharacterCount:
        result.originalCharacterCount,

      truncated: result.truncated,

      exceedsSpeechLimit: characterCount > 500

    });

  } catch (error) {

    console.error(
      "Document extraction error:",
      error.name
    );

    return res.status(422).json({

      success: false,

      message:
        "Unable to extract readable text. The document may be invalid, corrupted, encrypted or scanned."

    });

  }
};

module.exports = {
  extractDocument
};