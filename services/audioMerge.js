const ffmpeg = require("fluent-ffmpeg");
const ffmpegPath = require("@ffmpeg-installer/ffmpeg").path;
ffmpeg.setFfmpegPath(ffmpegPath);

function mergeAudios(inputFiles, outputFile) {
  return new Promise((resolve, reject) => {
    // Tạo file list.txt cho ffmpeg
    const fs = require("fs");
    const listFile = outputFile + ".txt";
    fs.writeFileSync(
      listFile,
      inputFiles.map(file => `file '${file}'`).join("\n"),
      "utf-8"
    );

    ffmpeg()
      .input(listFile)
      .inputOptions(["-f concat", "-safe 0"])
      .outputOptions("-c copy")
      .on("end", () => {
        fs.unlinkSync(listFile); // xóa file list tạm
        resolve(outputFile);
      })
      .on("error", err => reject(err))
      .save(outputFile);
  });
}

module.exports = { mergeAudios };
