const { Storage } = require("@google-cloud/storage");
const path = require("path");
const fs = require("fs");

const storage = new Storage({
  keyFilename: path.join(__dirname, "../gen-lang-client-0857179102-bb5e96d66c39.json"),
});

const bucketName = "chapterbk";
const bucket = storage.bucket(bucketName);

// =====================
// UPLOAD FILE TO GCS
// =====================
async function uploadToGCS(localPath, destination) {
  try {
    console.log("⏳ Uploading to GCS...", { localPath, destination });

    if (!fs.existsSync(localPath)) {
      console.error("❌ File không tồn tại:", localPath);
      throw new Error("File không tồn tại");
    }

    await bucket.upload(localPath, {
      destination,
      resumable: false,
      gzip: true,
      metadata: {
        cacheControl: "public, max-age=31536000",
      },
    });

    const publicUrl = `https://storage.googleapis.com/${bucketName}/${destination}`;
    console.log("🎉 Upload thành công →", publicUrl);

    return publicUrl;
  } catch (err) {
    console.error("🔥 GCS UPLOAD ERROR:", err);
    throw err;
  }
}

// =====================
// DELETE FILE FROM GCS
// =====================
async function deleteFromGCS(fileUrl) {
  try {
    if (!fileUrl) return;

    console.log("🗑️ Đang xóa file GCS:", fileUrl);

    // fileUrl dạng: https://storage.googleapis.com/chapterbk/videos/test.mp4
    const decoded = decodeURIComponent(fileUrl);

    const parts = decoded.split(`${bucketName}/`);
    if (parts.length < 2) {
      console.error("❌ Không thể extract file path từ URL:", fileUrl);
      return;
    }

    const filePath = parts[1]; // videos/test.mp4

    await bucket.file(filePath).delete();

    console.log("✅ Đã xóa GCS:", filePath);
  } catch (err) {
    console.error("🔥 GCS DELETE ERROR:", err);
  }
}

module.exports = {
  uploadToGCS,
  deleteFromGCS,
};
