// const express = require("express");
// const multer = require("multer");
// const fs = require("fs");
// const path = require("path");
// const Content = require("../models/content.model");
// const { translateContent } = require("../services/translate");
// const { createSynthesis } = require("../services/tts");

// const router = express.Router();

// const upload = multer({
//   dest: "uploads/",
//   limits: { fileSize: 20 * 1024 * 1024 },
// });

// router.post(
//   "/upload",
//   upload.fields([{ name: "file", maxCount: 1 }, { name: "image", maxCount: 1 }]),
//   async (req, res) => {
//     try {
//       let text = req.body.text;
//       if (req.files["file"]) {
//         text = fs.readFileSync(req.files["file"][0].path, "utf-8");
//       }
//       if (!text) throw new Error("Không có nội dung để xử lý");

//       const content = new Content({ text, status: "pending" });
//       await content.save();

//       const translatedText = await translateContent(content._id);
//       content.translatedText = translatedText;
//       await content.save();

//       if (!req.files["image"]) throw new Error("Cần upload một ảnh đại diện");
//       const imagePath = req.files["image"][0].path;
//       content.imagePaths = [imagePath];
//       await content.save();

//       const vbeeTaskId = await createSynthesis(content._id);
//       content.vbeeTaskId = vbeeTaskId;
//       content.status = "waiting_tts";
//       await content.save();

//       res.json({ message: "Nội dung đã được gửi xử lý", contentId: content._id });
//     } catch (err) {
//       console.error("Upload error:", err);
//       res.status(500).json({ error: err.message });
//     }
//   }
// );

// router.get("/:id", async (req, res) => {
//   try {
//     const content = await Content.findById(req.params.id);
//     if (!content) return res.status(404).json({ error: "Not found" });
//     res.json(content);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

// module.exports = router;
