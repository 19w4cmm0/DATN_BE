// routes/tts.routes.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const ttsController = require("../controllers/tts.controller");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// Get available voices
router.get("/voices", ttsController.getVoices);

// Process text and start TTS generation
router.post("/process", upload.single("file"), ttsController.processText);

// Get segment audio status and download
router.get("/segment/:sessionId/:segmentIndex", ttsController.getSegment);

// Merge all segments
router.post("/merge/:sessionId", ttsController.mergeSegments);

// Download merged audio
router.get("/download/:sessionId", ttsController.downloadMerged);

// Get session status
router.get("/status/:sessionId", ttsController.getStatus);

module.exports = router;



// Add route for downloading individual segment
router.get("/segment/:sessionId/:segmentIndex/download", ttsController.downloadSegment);