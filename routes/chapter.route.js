const express = require("express");
const multer = require("multer");
const controller = require("../controllers/chapter.controller");

const router = express.Router();

const upload = multer({
  dest: "uploads/",
});

router.post(
  "/upload",
  upload.fields([{ name: "file", maxCount: 1 }, { name: "image", maxCount: 50 }, { name: "audio", maxCount: 1 }]),
  controller.uploadChapter
);
router.post("/upload-client-video", upload.fields([{ name: "video", maxCount: 1 }]), controller.uploadClientVideo);

router.get("/getChapterByUserId", controller.getChapterByUserId);
router.get("/:id", controller.getChapterById);
router.delete("/:id", controller.deleteChapter);

module.exports = router;
