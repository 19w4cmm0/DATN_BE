const ffmpeg = require("fluent-ffmpeg");
const ffmpegStatic = require("ffmpeg-static");
const ffprobeStatic = require("ffprobe-static");
const path = require("path");
const fs = require("fs");

ffmpeg.setFfmpegPath(ffmpegStatic);
ffmpeg.setFfprobePath(ffprobeStatic.path);

function checkFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) throw new Error(`${label} KHÔNG tồn tại: ${filePath}`);
  const stats = fs.statSync(filePath);
  if (stats.size === 0) throw new Error(`${label} tồn tại nhưng RỖNG: ${filePath}`);
  console.log(`${label} OK: ${filePath}, size: ${stats.size} bytes`);
}

async function getAudioDuration(audioPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioPath, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration);
    });
  });
}

// async function generateVideo(audioPath, imagePaths, aspectRatio = "16:9") {
//   return new Promise(async (resolve, reject) => {
//     try {
//       checkFileExists(audioPath, "Audio");
//       if (!imagePaths || imagePaths.length === 0) return reject(new Error("No images"));

//       const outputDir = path.join(__dirname, "../uploads");
//       if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
//       const outputVideo = path.join(outputDir, `${Date.now()}_video.mp4`);

//       const firstImage = imagePaths[0];
      

//       // XÁC ĐỊNH KÍCH THƯỚC THEO TỈ LỆ
//       const sizes = {
//         "16:9": { width: 1280, height: 720 },
//         "9:16": { width: 720,  height: 1280 },
//         "1:1":  { width: 1080, height: 1080 }
//       };
//       const { width, height } = sizes[aspectRatio] || sizes["16:9"];

//       if (imagePaths.length === 1) {
//         // Chỉ 1 ảnh → loop
//         ffmpeg()
//           .input(firstImage)
//           .loop()
//           .input(audioPath)
//           .complexFilter([
//             `[0:v]scale=w=${width}:h=${height}:force_original_aspect_ratio=decrease,` +
//             `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black[v]`
//           ])
//           .outputOptions([
//             "-map", "[v]",
//             "-map", "1:a",
//             "-c:v", "libx264",
//             "-tune", "stillimage",
//             "-preset", "ultrafast",
//             "-c:a", "aac",
//             "-b:a", "192k",
//             "-pix_fmt", "yuv420p",
//             "-shortest"
//           ])
//           .save(outputVideo)
//           .on("end", () => {
//             console.log(`Video ${aspectRatio} (1 ảnh) hoàn tất`);
//             resolve(outputVideo);
//           })
//           .on("error", reject);

//       } else {
//         // Nhiều ảnh → slideshow
//         const audioDuration = await getAudioDuration(audioPath);
//         const durationPerImage = audioDuration / imagePaths.length;

//         const scaleFilter = `scale=w=${width}:h=${height}:force_original_aspect_ratio=decrease,` +
//                           `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black`;

//         const filterParts = imagePaths.map((_, i) => 
//           `[${i}:v]${scaleFilter},fps=25,trim=duration=${durationPerImage},setpts=PTS-STARTPTS[v${i}]`
//         );

//         const concatInput = imagePaths.map((_, i) => `[v${i}]`).join("");
//         filterParts.push(`${concatInput}concat=n=${imagePaths.length}:v=1:a=0[outv]`);

//         const cmd = ffmpeg();
//         imagePaths.forEach(img => cmd.input(img).inputOptions(["-loop", "1"]));
//         cmd.input(audioPath);

//         cmd
//           .complexFilter(filterParts.join(";"))
//           .outputOptions([
//             "-map", "[outv]",
//             "-map", `${imagePaths.length}:a`,
//             "-c:v", "libx264",
//             "-preset", "ultrafast",
//             "-c:a", "aac",
//             "-b:a", "192k",
//             "-pix_fmt", "yuv420p",
//             "-shortest"
//           ])
//           .save(outputVideo)
//           .on("end", () => {
//             console.log(`Slideshow ${aspectRatio} hoàn tất`);
//             resolve(outputVideo);
//           })
//           .on("error", reject);
//       }
//     } catch (err) {
//       reject(err);
//     }
//   });
// }
async function generateVideo(audioPath, imagePaths, aspectRatio = "16:9") {
  return new Promise(async (resolve, reject) => {
    try {
      checkFileExists(audioPath, "Audio");
      if (!imagePaths || imagePaths.length === 0) return reject(new Error("No images"));

      const outputDir = path.join(__dirname, "../uploads");
      if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
      const outputVideo = path.join(outputDir, `${Date.now()}_video.mp4`);

      const firstImage = imagePaths[0];

      // XÁC ĐỊNH KÍCH THƯỚC THEO TỈ LỆ
      const sizes = {
        "16:9": { width: 1280, height: 720 },
        "9:16": { width: 720,  height: 1280 },
        "1:1":  { width: 1080, height: 1080 }
      };
      const { width, height } = sizes[aspectRatio] || sizes["16:9"];

      if (imagePaths.length === 1) {
        // Chỉ 1 ảnh → loop
        ffmpeg()
          .input(firstImage)
          .inputOptions(["-loop", "1"])
          .input(audioPath)
          .complexFilter([
            `[0:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,` +
            `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black,fps=25[v]`
          ])
          .outputOptions([
            "-map", "[v]",
            "-map", "1:a",
            "-c:v", "libx264",
            "-tune", "stillimage",
            "-preset", "ultrafast",
            "-c:a", "aac",
            "-b:a", "192k",
            "-pix_fmt", "yuv420p",
            "-shortest"
          ])
          .save(outputVideo)
          .on("end", () => {
            console.log(`Video ${aspectRatio} (1 ảnh) hoàn tất`);
            resolve(outputVideo);
          })
          .on("error", (err) => {
            console.error("FFmpeg error (single image):", err.message);
            reject(err);
          });

      } else {
        // Nhiều ảnh → slideshow (dùng concat demuxer - ổn định hơn)
        const audioDuration = await getAudioDuration(audioPath);
        const durationPerImage = audioDuration / imagePaths.length;

        // Tạo video clips từ từng ảnh
        const tempClips = [];
        const tempDir = path.join(outputDir, `temp_${Date.now()}`);
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

        for (let i = 0; i < imagePaths.length; i++) {
          const clipPath = path.join(tempDir, `clip_${i}.mp4`);
          tempClips.push(clipPath);

          await new Promise((res, rej) => {
            ffmpeg()
              .input(imagePaths[i])
              .inputOptions(["-loop", "1", "-t", durationPerImage.toString()])
              .outputOptions([
                "-vf", `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:black,fps=25`,
                "-c:v", "libx264",
                "-preset", "ultrafast",
                "-pix_fmt", "yuv420p",
                "-an" 
              ])
              .save(clipPath)
              .on("end", res)
              .on("error", rej);
          });
        }

        // Tạo concat file
        const concatFilePath = path.join(tempDir, "concat.txt");
        const concatContent = tempClips.map(clip => `file '${clip}'`).join("\n");
        fs.writeFileSync(concatFilePath, concatContent);

        // Merge clips + audio
        ffmpeg()
          .input(concatFilePath)
          .inputOptions(["-f", "concat", "-safe", "0"])
          .input(audioPath)
          .outputOptions([
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest"
          ])
          .save(outputVideo)
          .on("start", (cmdLine) => {
            console.log("FFmpeg merge command:", cmdLine);
          })
          .on("end", () => {
            // Xóa temp files
            tempClips.forEach(clip => {
              if (fs.existsSync(clip)) fs.unlinkSync(clip);
            });
            if (fs.existsSync(concatFilePath)) fs.unlinkSync(concatFilePath);
            if (fs.existsSync(tempDir)) fs.rmdirSync(tempDir);

            console.log(`Slideshow ${aspectRatio} hoàn tất`);
            resolve(outputVideo);
          })
          .on("error", (err) => {
            console.error("FFmpeg error (slideshow):", err.message);
            // Cleanup on error
            tempClips.forEach(clip => {
              if (fs.existsSync(clip)) fs.unlinkSync(clip);
            });
            if (fs.existsSync(concatFilePath)) fs.unlinkSync(concatFilePath);
            if (fs.existsSync(tempDir)) fs.rmdirSync(tempDir);
            reject(err);
          });
      }
    } catch (err) {
      console.error("generateVideo error:", err);
      reject(err);
    }
  });
}

// Helper function để lấy duration của audio
async function getAudioDuration(audioPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(audioPath, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration);
    });
  });
}

// Helper function để lấy duration của video
async function getVideoDuration(videoPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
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
    const aspectRatio = req.body.aspectRatio || "16:9";
    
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
      aspectRatio: aspectRatio,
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
        console.log("Processing video with", imagePaths.length, "images");
        console.log("Audio path:", audioPath);
        console.log("Aspect ratio:", aspectRatio);
        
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
      { new: true }
    );
    
    res.json({ message: "Nội dung đã được xử lý", chapterId: chapter._id });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = { generateVideo };
