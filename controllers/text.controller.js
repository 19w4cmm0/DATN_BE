const TextDocument = require("../models/text.model");
const analyzeText = require("../utils/analyzeText");
const bucket = require("../config/gcs");
const User = require("../models/user.model");
const jwt = require("jsonwebtoken");

// Upload to Google Cloud Storage (tái dùng)
async function uploadToGCS(fileName, content) {
  if (!bucket || !bucket.name) {
    // nếu GCS chưa cấu hình, trả về null nhưng vẫn cho phép lưu vào DB
    return null;
  }

  const blob = bucket.file(`texts/${fileName}`);
  const blobStream = blob.createWriteStream({
    resumable: false,
    contentType: "text/plain",
  });

  return new Promise((resolve, reject) => {
    blobStream.on("error", (err) => {
      reject(err);
    });
    blobStream.on("finish", () => {
      const publicUrl = `https://storage.googleapis.com/${bucket.name}/${blob.name}`;
      resolve(publicUrl);
    });
    blobStream.end(Buffer.from(content, "utf8"));
  });
}

//[POST] /api/document/upload
exports.uploadText = async (req, res) => {
  try {
    let content;
    let fileName;
    const token = req.cookies.tokenUser;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    // verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findOne({ _id: decoded.id });
    if (!user) return res.status(404).json({ error: "User not found" });
    if (req.file) {
      content = req.file.buffer.toString("utf8");
      fileName = req.file.originalname || "uploaded.txt";
    } else if (req.body.text) {
      content = req.body.text;
      fileName = req.body.fileName || "pasted_text.txt";
    } else {
      return res.status(400).json({ error: "No file or text provided" });
    }

    // ✅ Lưu trước vào MongoDB để lấy _id
    const preview = content.split(/\s+/).slice(0, 200).join(" ");

    const document = new TextDocument({
      userId: user._id,
      fileName: null,
      name: req.body.name,
      content: preview,
      gcsUrl: null, // tạm thời null để upload sau
    });

    await document.save();

    // ✅ Tạo tên file duy nhất bằng _id
    const uniqueName = `${document._id}_${fileName}`;
    let gcsUrl = null;

    try {
      gcsUrl = await uploadToGCS(uniqueName, content);
      document.gcsUrl = gcsUrl;
      document.fileName = uniqueName;
      await document.save();
    } catch (gcsErr) {
      console.warn(
        "GCS upload failed, continuing without gcsUrl:",
        gcsErr.message || gcsErr
      );
    }

    res.json({
      documentId: document._id,
      fileName,
      gcsUrl,
      content,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: error.message });
  }
};

//[put] /api/document/:id
exports.updateText = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const { name } = req.body;

    if (!content || typeof content !== "string") {
      return res
        .status(400)
        .json({ error: "content is required and must be a string" });
    }

    const document = await TextDocument.findById(id);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    const analysis = analyzeText(content);
    document.content = content;
    document.analysis = analysis;
    document.updatedAt = new Date();
    document.name = name;

    // Attempt to upload new content to GCS (best-effort)
    try {
      const gcsUrl = await uploadToGCS(
        document.fileName || `updated_${Date.now()}.txt`,
        content
      );
      if (gcsUrl) document.gcsUrl = gcsUrl;
    } catch (gcsErr) {
      console.warn("GCS upload failed on update:", gcsErr.message || gcsErr);
    }

    await document.save();

    res.json({
      documentId: document._id,
      analysis,
      content,
      name
    });
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).json({ error: error.message });
  }
};

//[get] /api/document/:id
exports.getTextById = async (req, res) => {
  try {
    const document = await TextDocument.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }
    res.json(document);
  } catch (error) {
    console.error("GetById error:", error);
    res.status(500).json({ error: error.message });
  }
};

//[get] /api/document/
exports.getTextsByUser = async (req, res) => {
  try {
    const token = req.cookies.tokenUser;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id; // payload bạn encode khi login

    // Lấy documents theo userId
    const documents = await TextDocument.find({ userId }).sort({
      createdAt: -1,
    });
    res.json(documents);
  } catch (error) {
    console.error("GetByUser error:", error);
    res.status(500).json({ error: error.message });
  }
};

//[POST] /api/document/analyzeText
exports.analyzeText = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || text.trim() === "") {
      return res.status(400).json({ error: "No text provided" });
    }

    const analysis = await analyzeText(text);
    res.json({ analysis });
  } catch (error) {
    console.error("AnalyzeText Error:", error);
    res.status(500).json({ error: error.message });
  }
};

//[DELETE] /api/document/:id
exports.deleteText = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await TextDocument.findByIdAndDelete(id);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }
    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ error: error.message });
  }
};
