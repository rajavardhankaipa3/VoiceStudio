const cloudinary = require("../config/cloudinary");
const fs = require("fs");
const path = require("path");

// Upload audio to Cloudinary

const uploadAudio = async (filePath) => {

  if (!fs.existsSync(filePath)) {
    throw new Error("Audio file not found.");
  }

  const result = await cloudinary.uploader.upload(
    filePath,
    {
      resource_type: "video",
      type: "authenticated",
      folder: "voice-studio/audio",
      public_id: path.parse(filePath).name,
      overwrite: false
    }
  );

  return {
    publicId: result.public_id,
    resourceType: result.resource_type,
    deliveryType: result.type,
    format: result.format,
    bytes: result.bytes,
    duration: result.duration
  };
};

// Generate temporary authorized audio URL

const getAudioUrl = (publicId) => {

  return cloudinary.utils.private_download_url(
    publicId,
    "mp3",
    {
      resource_type: "video",
      type: "authenticated",
      expires_at: Math.floor(Date.now() / 1000) + 300
    }
  );
};

// Delete audio from Cloudinary

const deleteAudio = async (publicId) => {

  const result = await cloudinary.uploader.destroy(
    publicId,
    {
      resource_type: "video",
      type: "authenticated",
      invalidate: true
    }
  );

  return result;
};

module.exports = {
  uploadAudio,
  getAudioUrl,
  deleteAudio
};