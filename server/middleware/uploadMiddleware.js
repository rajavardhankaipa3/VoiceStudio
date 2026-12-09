const multer = require("multer");
const path = require("path");

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = {
  ".pdf": ["application/pdf"],

  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ],

  ".txt": ["text/plain"]
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const extension = path
    .extname(file.originalname)
    .toLowerCase();

  if (!allowedTypes[extension]) {
    return cb(
      new Error("Only PDF, DOCX and TXT files are allowed.")
    );
  }

  if (!allowedTypes[extension].includes(file.mimetype)) {
    return cb(
      new Error("Invalid document file type.")
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 0,
    parts: 2
  }
});

const uploadDocument = (req, res, next) => {
  upload.single("file")(req, res, (error) => {

    if (error instanceof multer.MulterError) {

      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message: "File size must not exceed 5 MB."
        });
      }

      return res.status(400).json({
        success: false,
        message: "Invalid file upload."
      });
    }

    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    next();
  });
};

module.exports = uploadDocument;