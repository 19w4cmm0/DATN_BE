const express = require('express');
const router = express.Router();
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const fs = require("fs");
const upload = multer({ dest: "uploads/" });

const controller = require('../controllers/novel.controller');

router.get('/getNovel', controller.getNovel);
router.get('/getNovelById/:novelId', controller.getNovelById);
router.post('/create', upload.single("thumbnail"), controller.createNovel);
router.post('/edit/:novelId', upload.single("thumbnail"), controller.editNovel);
router.delete('/delete/:novelId', controller.deleteNovel);

module.exports = router;