const Novel = require("../models/novel.model");
const User = require("../models/user.model");
const cloudinary = require("../config/cloudinary");
const fs = require("fs");

// [GET] /api/novel/:tokenUser
const jwt = require("jsonwebtoken");

exports.getNovel = async (req, res) => {
  try {
    const token = req.cookies.tokenUser;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    // verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // decoded.id = userId
    const novel = await Novel.find({ userId: decoded.id });
    res.json(novel);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// [GET] /api/novel/:novelId
exports.getNovelById = async (req, res) => {
  try {
    console.log(req.params);
    const novelId = req.params.novelId;
    const novel = await Novel.findOne({ _id: novelId });
    if (!novel) return res.status(404).json({ error: "Novel not found" });
    res.json(novel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// [POST] /api/novel/:tokenUser
exports.createNovel = async (req, res) => {
  try {
    const token = req.cookies.tokenUser;
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    // verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findOne({ _id: decoded.id });
    if (!user) return res.status(404).json({ error: "User not found" });

    let thumbnailUrl = "";

    // Nếu có file gửi lên thì upload lên Cloudinary
    if (req.file) {
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "novels",
      });
      thumbnailUrl = result.secure_url;

      // Xoá file local sau khi upload xong
      fs.unlinkSync(req.file.path);
    }

    const newNovel = new Novel({
      ...req.body,
      userId: user._id,
      thumbnail: thumbnailUrl || req.body.thumbnail, // nếu client có gửi link sẵn
    });
    await newNovel.save();
    res.status(201).json(newNovel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// [PUT] /api/novel/:novelId
exports.editNovel = async (req, res) => {
  try {
    const novelId = req.params.novelId;
    const novel = await Novel.findById(novelId);

    if (!novel) return res.status(404).json({ error: "Novel not found" });

    let thumbnailUrl = novel.thumbnail; // mặc định giữ nguyên thumbnail cũ

    // Nếu có upload file mới
    if (req.file) {
      if (novel.thumbnail && novel.thumbnail.includes("cloudinary")) {
        const publicId = novel.thumbnail.split("/").pop().split(".")[0];
        await cloudinary.uploader.destroy(`novels/${publicId}`);
      }
      const result = await cloudinary.uploader.upload(req.file.path, {
        folder: "novels",
      });
      thumbnailUrl = result.secure_url;
      fs.unlinkSync(req.file.path);
    } else if (req.body.thumbnail) {
      // Nếu client gửi link thumbnail mới
      thumbnailUrl = req.body.thumbnail;
    }

    const updateData = {
      ...req.body,
    };

    // Nếu thumbnail có giá trị thì mới update field này
    if (thumbnailUrl) {
      updateData.thumbnail = thumbnailUrl;
    }

    const updatedNovel = await Novel.findByIdAndUpdate(novelId, updateData, {
      new: true,
    });

    res.json(updatedNovel);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// [DELETE] /api/novel/:novelId
exports.deleteNovel = async (req, res) => {
  try {
    const novelId = req.params.novelId;
    const novel = await Novel.findById(novelId);
    if (!novel) return res.status(404).json({ error: "Novel not found" });

    // Xoá thumbnail trên Cloudinary nếu có
    if (novel.thumbnail && novel.thumbnail.includes("cloudinary")) {
      const publicId = novel.thumbnail.split("/").pop().split(".")[0];
      await cloudinary.uploader.destroy(`novels/${publicId}`);
    }

    await Novel.findByIdAndDelete(novelId);
    res.json({ message: "Novel deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};  