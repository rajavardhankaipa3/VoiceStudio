import { useRef, useState } from "react";
import { extractDocument } from "../services/api";
import "./DocumentUpload.css";
import { getUsageErrorMessage } from "../utils/usageErrors";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_SPEECH_LENGTH = 500;

const ALLOWED_EXTENSIONS = [
  "pdf",
  "docx",
  "txt"
];

export default function DocumentUpload({
  onApply
}) {

  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [extractedText, setExtractedText] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [truncated, setTruncated] = useState(false);

  const characterCount = extractedText.length;

  const wordCount = extractedText.trim()
    ? extractedText.trim().split(/\s+/).length
    : 0;

  const formatFileSize = (bytes) => {

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Validate selected file

  const handleFile = (selectedFile) => {

    if (!selectedFile || loading) return;

    setError("");
    setSuccess("");
    setExtractedText("");
    setTruncated(false);
    setFile(null);

    const extension = selectedFile.name
      .split(".")
      .pop()
      .toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {

      setError(
        "Only PDF, DOCX and TXT files are allowed."
      );

      return;
    }

    if (selectedFile.size === 0) {

      setError("The selected document is empty.");

      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {

      setError(
        "File size must not exceed 5 MB."
      );

      return;
    }

    setFile(selectedFile);

    setSuccess("Document selected successfully.");
  };

  // Browse file

  const handleFileChange = (event) => {

    handleFile(event.target.files?.[0]);

    event.target.value = "";
  };

  // Drag and drop

  const handleDragOver = (event) => {

    event.preventDefault();

    if (!loading) {
      setDragging(true);
    }
  };

  const handleDragLeave = (event) => {

    event.preventDefault();

    setDragging(false);
  };

  const handleDrop = (event) => {

    event.preventDefault();

    setDragging(false);

    if (loading) return;

    handleFile(event.dataTransfer.files?.[0]);
  };

  // Remove selected document

  const handleRemove = () => {

    if (loading) return;

    setFile(null);
    setExtractedText("");
    setError("");
    setSuccess("");
    setTruncated(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Extract document text

  const handleExtract = async () => {

    if (loading) return;

    if (!file) {

      setError("Please select a document.");

      return;
    }

    try {

      setLoading(true);
      setError("");
      setSuccess("");
      setExtractedText("");
      setTruncated(false);

      const data = await extractDocument(file);

      if (
        !data.success ||
        typeof data.extractedText !== "string" ||
        !data.extractedText.trim()
      ) {

        throw new Error(
          data.message || "Text extraction failed."
        );
      }

      setExtractedText(data.extractedText);

      setTruncated(Boolean(data.truncated));

      setSuccess(
        "Text extracted successfully."
      );

   } catch (err) {

  setError(
    getUsageErrorMessage(
      err,
      "Unable to extract document text."
    )
  );

} finally {

  setLoading(false);

}
  };

  // Apply extracted text

  const handleApply = () => {

    const cleanText = extractedText.trim();

    if (!cleanText) {

      setError("Extracted text is empty.");

      return;
    }

    if (cleanText.length > MAX_SPEECH_LENGTH) {

      setError(
        "Please shorten the text to 500 characters before applying it."
      );

      return;
    }

    onApply(cleanText);

    setError("");

    setSuccess(
      "Extracted text applied successfully."
    );
  };

  // Copy extracted text

  const handleCopy = async () => {

    try {

      await navigator.clipboard.writeText(
        extractedText
      );

      setError("");

      setSuccess(
        "Extracted text copied successfully."
      );

    } catch {

      setError("Unable to copy extracted text.");
    }
  };

  // Keep only first 500 characters

  const handleShorten = () => {

    let shortened = extractedText
      .trim()
      .slice(0, MAX_SPEECH_LENGTH);

    // Avoid splitting a Unicode surrogate pair

    if (/[\uD800-\uDBFF]$/.test(shortened)) {
      shortened = shortened.slice(0, -1);
    }

    setExtractedText(shortened);

    setError("");

    setSuccess(
      "Text shortened to the speech generation limit."
    );
  };

  return (

    <section className="document-upload">

      <div className="document-heading">

        <span className="document-icon">
          📄
        </span>

        <div>

          <h2>Document to Speech</h2>

          <p>
            Upload documents and convert their
            content into natural speech.
          </p>

        </div>

      </div>

      {/* Hidden file input */}

      <input

        ref={fileInputRef}

        type="file"

        accept=".pdf,.docx,.txt"

        onChange={handleFileChange}

        disabled={loading}

        hidden

      />

      {/* Drag and drop area */}

      <div

        className={
          `document-dropzone ${
            dragging ? "dragging" : ""
          }`
        }

        onDragOver={handleDragOver}

        onDragLeave={handleDragLeave}

        onDrop={handleDrop}

      >

        <div className="upload-cloud">
          ☁️
        </div>

        <h3>
          Drag & drop your document here
        </h3>

        <p>
          or select a file from your device
        </p>

        <button

          type="button"

          className="browse-file-btn"

          disabled={loading}

          onClick={() =>
            fileInputRef.current?.click()
          }

        >

          Browse Files

        </button>

        <span className="document-formats">

          PDF, DOCX, TXT • Maximum 5 MB

        </span>

      </div>

      {/* Selected file */}

      {file && (

        <div className="selected-document">

          <span className="selected-file-icon">
            📄
          </span>

          <div className="selected-file-details">

            <strong>{file.name}</strong>

            <span>
              {formatFileSize(file.size)}
            </span>

          </div>

          <button

            type="button"

            className="remove-document-btn"

            onClick={handleRemove}

            disabled={loading}

            aria-label="Remove document"

          >

            ✕

          </button>

        </div>

      )}

      {/* Extract button */}

      <button

        type="button"

        className="extract-text-btn"

        onClick={handleExtract}

        disabled={!file || loading}

      >

        {loading
          ? "Extracting Text..."
          : "📄 Extract Text"}

      </button>

      {/* Loading */}

      {loading && (

        <div
          className="document-loading"
          role="status"
        >

          <span className="document-spinner" />

          Processing your document...

        </div>

      )}

      {/* Messages */}

      {error && (

        <div
          className="document-error"
          role="alert"
        >

          ⚠️ {error}

        </div>

      )}

      {success && (

        <div
          className="document-success"
          role="status"
        >

          ✓ {success}

        </div>

      )}

      {/* Extracted text preview */}

      {extractedText && (

        <div className="document-result">

          <div className="document-result-heading">

            <label htmlFor="document-text">

              Extracted Text

            </label>

            <span>

              {characterCount} characters

            </span>

          </div>

          <textarea

            id="document-text"

            className="document-result-text"

            value={extractedText}

            onChange={(event) => {

              setExtractedText(event.target.value);

              setError("");
              setSuccess("");

            }}

            maxLength={50000}

            rows={7}

          />

          <div className="document-text-stats">

            <span>{wordCount} words</span>

            <span>
              {characterCount} characters
            </span>

          </div>

          {truncated && (

            <div className="document-warning">

              The original document exceeded
              the 50,000-character extraction
              limit. Only the first portion
              was returned.

            </div>

          )}

          {characterCount > MAX_SPEECH_LENGTH && (

            <div className="document-warning">

              Speech generation supports a
              maximum of 500 characters.

              Edit the text manually or use
              the first 500 characters.

              <button

                type="button"

                className="shorten-text-btn"

                onClick={handleShorten}

              >

                Keep First 500 Characters

              </button>

            </div>

          )}

          <div className="document-actions">

            <button

              type="button"

              className="apply-document-btn"

              onClick={handleApply}

              disabled={
                !extractedText.trim() ||
                characterCount > MAX_SPEECH_LENGTH
              }

            >

              Use Extracted Text

            </button>

            <button

              type="button"

              className="copy-document-btn"

              onClick={handleCopy}

            >

              Copy Text

            </button>

            <button

              type="button"

              className="copy-document-btn"

              onClick={handleRemove}

            >

              Clear

            </button>

          </div>

        </div>

      )}

      <div className="document-footer">

        🔒 Documents are processed in memory.
        Avoid uploading confidential documents.

      </div>

    </section>

  );
}