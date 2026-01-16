const fs = require("fs");
const Chapter = require("../models/chapter.model");
const path = require("path");
const { translateContent } = require("../services/translate");
const { createSynthesis } = require("../services/tts");
const { generateVideo } = require("../services/video"); // import hàm generateVideo
const { splitText } = require("../utils/splitText");
const Novel = require("../models/novel.model");
const { uploadToGCS } = require("../services/gcsVideo");
const jwt = require("jsonwebtoken");
const ffmpeg = require("fluent-ffmpeg");
const { deleteFromGCS } = require("../services/gcsVideo");

function getVideoDuration(path) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(path, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration);
    });
  });
}
exports.uploadChapter = async (req, res) => {
  try {
    console.log(req.body);
    const token = req.cookies.tokenUser;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    // verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    let text = req.body.text;
    const aspectRatio = req.body.aspectRatio;
    if (req.files["file"]) {
      text = fs.readFileSync(req.files["file"][0].path, "utf-8");
    }
    if (!text && !req.files["audio"])
      throw new Error("Không có nội dung để xử lý");

    const chapter = new Chapter({
      text,
      userId: decoded.id,
      videoTitle: req.body.videoTitle,
      episodeNumber: req.body.episodeNumber,
      description: req.body.description,
      novelId: req.body.novelId,
      aspectRatio: req.body.aspectRatio,
      status: "pending",
      novelTitle: req.body.novelTitle || "none",
    });
    await chapter.save();

    // Nếu có audio upload sẵn
    if (req.files["audio"]) {
      const audioPath = req.files["audio"][0].path;
      chapter.audioPath = audioPath;

      if (req.files["image"]) {
        const imagePaths = req.files["image"].map((f) => f.path);
        chapter.imagePaths = imagePaths;
        console.log("imagePaths", imagePaths);
        console.log("audioPath", audioPath);
        const videoPath = await generateVideo(
          audioPath,
          imagePaths,
          aspectRatio
        );
        const duration = await getVideoDuration(videoPath);
        chapter.duration = duration;

        const gcsPath = `videos/${chapter._id}-${Date.now()}.mp4`;
        const publicUrl = await uploadToGCS(videoPath, gcsPath);

        chapter.videoPath = publicUrl;
        chapter.previewUrl = publicUrl;
        chapter.status = "ready_video";
      } else {
        chapter.status = "ready_audio";
      }

      await chapter.save();
    } else {
      // Nếu không có audio thì dịch + TTS
      const translatedText = await translateContent(chapter._id);
      chapter.translatedText = translatedText;
      await chapter.save();

      if (!req.files["image"]) throw new Error("Cần upload một ảnh đại diện");
      const imagePath = req.files["image"][0].path;
      chapter.imagePaths = [imagePath];
      await chapter.save();

      // Chia text thành nhiều đoạn
      const parts = splitText(translatedText);
      chapter.vbeeTaskIds = [];
      chapter.receivedAudios = [];
      chapter.status = "waiting_tts";
      await chapter.save();

      // Gọi createSynthesis cho từng đoạn
      for (const part of parts) {
        const requestId = await createSynthesis(chapter._id, part);
        chapter.vbeeTaskIds.push(requestId);
        await chapter.save();
      }
    }
    await Novel.findByIdAndUpdate(
      chapter.novelId,
      { $inc: { chapter: 1 } },
      {
        new: true,
      }
    );
    res.json({ message: "Nội dung đã được xử lý", chapterId: chapter._id });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.uploadClientVideo = async (req, res) => {
  try {
    console.log("here")
    console.log(req.files)
    const token = req.cookies.tokenUser;
    console.log(token)
    console.log(req.body)
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!req.files["video"]) {
      return res.status(400).json({ error: "Không nhận được video!" });
    }
    console.log(req.files)

    const videoPath = req.files["video"][0].path;
    const aspectRatio = req.body.aspectRatio || "16:9";
    const text = req.body.text || "";

    // tạo chapter mới
    const chapter = new Chapter({
      text,
      userId: decoded.id,
      videoTitle: req.body.videoTitle,
      episodeNumber: req.body.episodeNumber,
      description: req.body.description,
      novelId: req.body.novelId,
      novelTitle: req.body.novelTitle,
      status: "pending",
      aspectRatio
    });

    await chapter.save();

    // lấy duration video
    const duration = await getVideoDuration(videoPath);
    chapter.duration = duration;

    // Upload video lên GCS
    const gcsPath = `videos/${chapter._id}-${Date.now()}.mp4`;
    const publicUrl = await uploadToGCS(videoPath, gcsPath);

    chapter.videoPath = publicUrl;
    chapter.previewUrl = publicUrl;
    chapter.status = "ready_video";

    await chapter.save();

    res.json({ message: "Đã lưu video client render", chapterId: chapter._id });

  } catch (err) {
    console.error("Client Render Upload Error:", err);
    res.status(500).json({ error: err.message });
  }
};


exports.getChapterById = async (req, res) => {
  try {
    const chapter = await Chapter.findById(req.params.id);
    if (!chapter) return res.status(404).json({ error: "Not found" });
    res.json(chapter);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// Update getChapterByUserId to return all chapters
exports.getChapterByUserId = async (req, res) => {
  try {
    const token = req.cookies.tokenUser;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const chapters = await Chapter.find({ userId: decoded.id }).sort({
      createdAt: -1,
    }); // Most recent first

    res.json(chapters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// [delete] /api/chapter/:id
exports.deleteChapter = async (req, res) => {
  try {
    const token = req.cookies.tokenUser;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const chapterId = req.params.id;
    const chapter = await Chapter.findById(chapterId);

    if (!chapter) return res.status(404).json({ error: "Chapter not found" });

    // Chỉ cho phép xóa chapter của chính user đó
    if (chapter.userId.toString() !== decoded.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    // Xóa file trên Google Cloud (video, preview, audio nếu có)
    if (chapter.videoPath) await deleteFromGCS(chapter.videoPath);
    if (chapter.previewUrl) await deleteFromGCS(chapter.previewUrl);

    // Nếu lưu nhiều image trên GCS (nếu bạn có upload ảnh lên GCS)
    if (chapter.gcsImagePaths && chapter.gcsImagePaths.length > 0) {
      for (const img of chapter.gcsImagePaths) {
        await deleteFromGCS(img);
      }
    }

    // Nếu audio đã upload lên GCS
    if (chapter.gcsAudioPath) {
      await deleteFromGCS(chapter.gcsAudioPath);
    }

    // Xóa record trong MongoDB
    await Chapter.findByIdAndDelete(chapterId);

    res.json({ message: "Xóa chapter thành công" });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({ error: err.message });
  }
};