
// const textToSpeech = require("@google-cloud/text-to-speech");
// const fs = require("fs").promises;
// const fsSync = require("fs");
// const path = require("path");
// const { v4: uuidv4 } = require("uuid");
// const ffmpeg = require("fluent-ffmpeg");

// const client = new textToSpeech.TextToSpeechClient();

// // Store sessions in memory (use Redis in production)
// const sessions = new Map();

// // Smart text splitting based on length
// function smartSplit(text) {
//   const textLength = text.length;
  
//   // Ngắn (< 5000 ký tự): Không chia, trả về toàn bộ
//   if (textLength < 5000) {
//     return [text.trim()];
//   }
  
//   // Trung bình (5000-15000): Chia 2-3 đoạn
//   // Dài (15000-30000): Chia 4-6 đoạn
//   // Rất dài (>30000): Chia nhiều đoạn, mỗi đoạn ~5000-7000 ký tự
  
//   let targetSegmentLength;
//   if (textLength < 15000) {
//     targetSegmentLength = Math.ceil(textLength / 2); // 2-3 đoạn
//   } else if (textLength < 30000) {
//     targetSegmentLength = Math.ceil(textLength / 5); // 4-6 đoạn
//   } else {
//     targetSegmentLength = 6000; // Mỗi đoạn ~6000 ký tự
//   }
  
//   // Thêm khoảng trắng sau dấu câu nếu thiếu
//   text = text.replace(/([.?!])([^""\n\s])/g, "$1 $2");

//   // Chia câu cơ bản
//   let sentences = text
//     .split(/(?<=[.?!][""']?)\s+(?=[A-ZÀÂÁẢÃẠĂẰẮẲẴẶÊỀẾỂỄỆÔỒỐỔỖỘƠỜỚỞỠỢƯỪỨỬỮỰÌÍỈĨỊÒÓỎÕỌÙÚỦŨỤỲÝỶỸỴĐ"])/)
//     .map((s) => s.trim())
//     .filter((s) => s.length > 0);

//   // Nhóm các câu thành các đoạn có độ dài phù hợp
//   const segments = [];
//   let currentSegment = "";
  
//   for (let sentence of sentences) {
//     // Nếu câu hiện tại quá dài, chia nhỏ nó trước
//     if (sentence.length > targetSegmentLength * 1.5) {
//       // Lưu đoạn hiện tại nếu có
//       if (currentSegment.trim()) {
//         segments.push(currentSegment.trim());
//         currentSegment = "";
//       }
      
//       // Chia câu dài thành các phần nhỏ
//       let temp = sentence;
//       while (temp.length > targetSegmentLength) {
//         let cutIndex = temp.lastIndexOf(" ", targetSegmentLength);
//         if (cutIndex <= 0) cutIndex = targetSegmentLength;
//         segments.push(temp.slice(0, cutIndex).trim());
//         temp = temp.slice(cutIndex).trim();
//       }
//       if (temp) currentSegment = temp;
//     } else {
//       // Thêm câu vào đoạn hiện tại
//       const testSegment = currentSegment 
//         ? currentSegment + " " + sentence 
//         : sentence;
      
//       // Nếu thêm câu này vượt quá độ dài mục tiêu
//       if (testSegment.length > targetSegmentLength && currentSegment) {
//         segments.push(currentSegment.trim());
//         currentSegment = sentence;
//       } else {
//         currentSegment = testSegment;
//       }
//     }
//   }
  
//   // Thêm đoạn cuối cùng
//   if (currentSegment.trim()) {
//     segments.push(currentSegment.trim());
//   }
  
//   // Log thông tin chia đoạn
//   console.log(`📊 Text length: ${textLength} chars`);
//   console.log(`📊 Split into ${segments.length} segments`);
//   segments.forEach((seg, idx) => {
//     console.log(`   Segment ${idx + 1}: ${seg.length} chars`);
//   });
  
//   return segments.length > 0 ? segments : [text.trim()];
// }

// // Create SSML
// function createSSML(text, rate = "0.92", pitch = "-3st") {
//   const escapedText = text
//     .replace(/&/g, "&amp;")
//     .replace(/</g, "&lt;")
//     .replace(/>/g, "&gt;");

//   return `<speak>
//     <prosody rate="${rate}" pitch="${pitch}">
//       ${escapedText}
//     </prosody>
//   </speak>`;
// }

// // Get available voices
// exports.getVoices = async (req, res) => {
//   try {
//     const [result] = await client.listVoices({ languageCode: "vi-VN" });
//     const voices = result.voices.map((voice) => ({
//       name: voice.name,
//       languageCodes: voice.languageCodes,
//       ssmlGender: voice.ssmlGender,
//       naturalSampleRateHertz: voice.naturalSampleRateHertz,
//     }));

//     res.json({
//       success: true,
//       voices,
//     });
//   } catch (error) {
//     console.error("Error getting voices:", error);
//     res.status(500).json({
//       success: false,
//       error: "Failed to get voices",
//     });
//   }
// };

// // Process text and start TTS generation
// exports.processText = async (req, res) => {
//   try {
//     let text = "";

//     // Get text from file or body
//     if (req.file) {
//       text = req.file.buffer.toString("utf8");
//     } else if (req.body.text) {
//       text = req.body.text;
//     } else {
//       return res.status(400).json({
//         success: false,
//         error: "No text or file provided",
//       });
//     }

//     const {
//       voice = "vi-VN-Chirp3-HD-Despina",
//       rate = "0.92",
//       pitch = "-3st",
//     } = req.body;

//     // Split text into segments
//     const segments = smartSplit(text, 400);
//     const sessionId = uuidv4();

//     // Create session directory
//     const sessionDir = path.join(__dirname, "../temp", sessionId);
//     await fs.mkdir(sessionDir, { recursive: true });

//     // Initialize session
//     const session = {
//       id: sessionId,
//       totalSegments: segments.length,
//       segments: segments.map((text, index) => ({
//         index,
//         text,
//         status: "pending",
//         audioPath: null,
//         error: null,
//       })),
//       voice,
//       rate,
//       pitch,
//       mergedPath: null,
//       createdAt: new Date(),
//     };

//     sessions.set(sessionId, session);

//     // Start processing segments in background
//     processSegments(sessionId, segments, voice, rate, pitch, sessionDir);

//     res.json({
//       success: true,
//       sessionId,
//       totalSegments: segments.length,
//       segments: segments.map((text, index) => ({
//         index,
//         text: text.substring(0, 100) + (text.length > 100 ? "..." : ""),
//       })),
//     });
//   } catch (error) {
//     console.error("Error processing text:", error);
//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// };

// // Process segments in background
// async function processSegments(
//   sessionId,
//   segments,
//   voice,
//   rate,
//   pitch,
//   sessionDir
// ) {
//   const session = sessions.get(sessionId);

//   for (let i = 0; i < segments.length; i++) {
//     try {
//       session.segments[i].status = "processing";

//       const ssml = createSSML(segments[i], rate, pitch);
//       const request = {
//         input: { ssml },
//         voice: { languageCode: "vi-VN", name: voice },
//         audioConfig: { audioEncoding: "MP3" },
//       };

//       const [response] = await client.synthesizeSpeech(request);

//       const audioPath = path.join(sessionDir, `segment_${i}.mp3`);
//       await fs.writeFile(audioPath, response.audioContent, "binary");

//       session.segments[i].status = "completed";
//       session.segments[i].audioPath = audioPath;

//       console.log(`✅ Segment ${i + 1}/${segments.length} completed`);
//     } catch (error) {
//       console.error(`❌ Error processing segment ${i}:`, error);
//       session.segments[i].status = "error";
//       session.segments[i].error = error.message;
//     }
//   }

//   console.log(`✅ All segments processed for session ${sessionId}`);
// }

// // Get segment audio
// exports.getSegment = async (req, res) => {
//   try {
//     const { sessionId, segmentIndex } = req.params;
//     const session = sessions.get(sessionId);

//     if (!session) {
//       return res.status(404).json({
//         success: false,
//         error: "Session not found",
//       });
//     }

//     const segment = session.segments[parseInt(segmentIndex)];

//     if (!segment) {
//       return res.status(404).json({
//         success: false,
//         error: "Segment not found",
//       });
//     }

//     res.json({
//       success: true,
//       segment: {
//         index: segment.index,
//         text: segment.text,
//         status: segment.status,
//         error: segment.error,
//       },
//     });

//     // If completed, also send audio file
//     if (segment.status === "completed" && segment.audioPath) {
//       // Client will make another request to download
//     }
//   } catch (error) {
//     console.error("Error getting segment:", error);
//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// };

// // Download segment audio
// exports.downloadSegment = async (req, res) => {
//   try {
//     const { sessionId, segmentIndex } = req.params;
//     const session = sessions.get(sessionId);

//     if (!session) {
//       return res.status(404).json({ success: false, error: "Session not found" });
//     }

//     const segment = session.segments[parseInt(segmentIndex)];

//     if (segment.status !== "completed" || !segment.audioPath) {
//       return res.status(400).json({ success: false, error: "Segment not ready" });
//     }

//     res.setHeader("Content-Type", "audio/mpeg");
//     res.setHeader(
//       "Content-Disposition",
//       `attachment; filename="segment_${segmentIndex}.mp3"`
//     );

//     const fileStream = fsSync.createReadStream(segment.audioPath);
//     fileStream.pipe(res);
//   } catch (error) {
//     console.error("Error downloading segment:", error);
//     res.status(500).json({ success: false, error: error.message });
//   }
// };

// // Merge all segments
// exports.mergeSegments = async (req, res) => {
//   try {
//     const { sessionId } = req.params;
//     const session = sessions.get(sessionId);

//     if (!session) {
//       return res.status(404).json({
//         success: false,
//         error: "Session not found",
//       });
//     }

//     // Check all segments completed
//     const allCompleted = session.segments.every((s) => s.status === "completed");
//     if (!allCompleted) {
//       return res.status(400).json({
//         success: false,
//         error: "Not all segments completed",
//       });
//     }

//     const sessionDir = path.join(__dirname, "../temp", sessionId);
//     const mergedPath = path.join(sessionDir, "merged.mp3");

//     // Create concat file list
//     const fileListPath = path.join(sessionDir, "filelist.txt");
//     const fileList = session.segments
//       .map((s) => `file '${path.basename(s.audioPath)}'`)
//       .join("\n");

//     await fs.writeFile(fileListPath, fileList);

//     // Merge using ffmpeg
//     await new Promise((resolve, reject) => {
//       ffmpeg()
//         .input(fileListPath)
//         .inputOptions(["-f concat", "-safe 0"])
//         .outputOptions(["-c copy"])
//         .output(mergedPath)
//         .on("end", resolve)
//         .on("error", reject)
//         .run();
//     });

//     session.mergedPath = mergedPath;

//     res.json({
//       success: true,
//       message: "Segments merged successfully",
//     });
//   } catch (error) {
//     console.error("Error merging segments:", error);
//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// };

// // Download merged audio
// exports.downloadMerged = async (req, res) => {
//   try {
//     const { sessionId } = req.params;
//     const session = sessions.get(sessionId);

//     if (!session || !session.mergedPath) {
//       return res.status(404).json({
//         success: false,
//         error: "Merged file not found",
//       });
//     }

//     res.setHeader("Content-Type", "audio/mpeg");
//     res.setHeader(
//       "Content-Disposition",
//       `attachment; filename="merged_audio.mp3"`
//     );

//     const fileStream = fsSync.createReadStream(session.mergedPath);
//     fileStream.pipe(res);
//   } catch (error) {
//     console.error("Error downloading merged:", error);
//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// };

// // Get session status
// exports.getStatus = async (req, res) => {
//   try {
//     const { sessionId } = req.params;
//     const session = sessions.get(sessionId);

//     if (!session) {
//       return res.status(404).json({
//         success: false,
//         error: "Session not found",
//       });
//     }

//     const completedCount = session.segments.filter(
//       (s) => s.status === "completed"
//     ).length;

//     res.json({
//       success: true,
//       sessionId: session.id,
//       totalSegments: session.totalSegments,
//       completedSegments: completedCount,
//       progress: Math.round((completedCount / session.totalSegments) * 100),
//       segments: session.segments.map((s) => ({
//         index: s.index,
//         status: s.status,
//         text: s.text.substring(0, 50) + "...",
//         hasAudio: s.audioPath !== null,
//       })),
//       merged: session.mergedPath !== null,
//     });
//   } catch (error) {
//     console.error("Error getting status:", error);
//     res.status(500).json({
//       success: false,
//       error: error.message,
//     });
//   }
// };
const textToSpeech = require("@google-cloud/text-to-speech");
const fs = require("fs").promises;
const fsSync = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const ffmpeg = require("fluent-ffmpeg");

const client = new textToSpeech.TextToSpeechClient();

// Store sessions in memory (use Redis in production)
const sessions = new Map();

// Smart text splitting based on length
function smartSplit(text) {
  const textLength = text.length;
  
  // Google TTS limit: 5000 bytes (SSML adds ~150 bytes overhead)
  // Safe limit for text: ~4500 characters (considering UTF-8 can be 1-4 bytes per char)
  // For Vietnamese: average ~1.5 bytes per char, so ~3000 chars is safe
  const SAFE_SEGMENT_LENGTH = 3000;
  
  // Ngắn (< 3000 ký tự): Không chia, trả về toàn bộ
  if (textLength < SAFE_SEGMENT_LENGTH) {
    return [text.trim()];
  }
  
  // Trung bình (3000-9000): Chia 2-3 đoạn
  // Dài (9000-18000): Chia 4-6 đoạn
  // Rất dài (>18000): Chia nhiều đoạn, mỗi đoạn ~3000 ký tự
  
  let targetSegmentLength;
  if (textLength < 9000) {
    targetSegmentLength = Math.ceil(textLength / Math.ceil(textLength / SAFE_SEGMENT_LENGTH));
  } else if (textLength < 18000) {
    targetSegmentLength = Math.ceil(textLength / Math.ceil(textLength / SAFE_SEGMENT_LENGTH));
  } else {
    targetSegmentLength = SAFE_SEGMENT_LENGTH;
  }
  
  // Thêm khoảng trắng sau dấu câu nếu thiếu
  text = text.replace(/([.?!])([^""\n\s])/g, "$1 $2");

  // Chia câu cơ bản
  let sentences = text
    .split(/(?<=[.?!][""']?)\s+(?=[A-ZÀÂÁẢÃẠĂẰẮẲẴẶÊỀẾỂỄỆÔỒỐỔỖỘƠỜỚỞỠỢƯỪỨỬỮỰÌÍỈĨỊÒÓỎÕỌÙÚỦŨỤỲÝỶỸỴĐ"])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  // Nhóm các câu thành các đoạn có độ dài phù hợp
  const segments = [];
  let currentSegment = "";
  
  for (let sentence of sentences) {
    // Nếu câu hiện tại quá dài, chia nhỏ nó trước
    if (sentence.length > targetSegmentLength) {
      // Lưu đoạn hiện tại nếu có
      if (currentSegment.trim()) {
        segments.push(currentSegment.trim());
        currentSegment = "";
      }
      
      // Chia câu dài thành các phần nhỏ theo khoảng trắng
      let temp = sentence;
      while (temp.length > targetSegmentLength) {
        let cutIndex = temp.lastIndexOf(" ", targetSegmentLength);
        if (cutIndex <= 0) cutIndex = targetSegmentLength;
        segments.push(temp.slice(0, cutIndex).trim());
        temp = temp.slice(cutIndex).trim();
      }
      if (temp) currentSegment = temp;
    } else {
      // Thêm câu vào đoạn hiện tại
      const testSegment = currentSegment 
        ? currentSegment + " " + sentence 
        : sentence;
      
      // Nếu thêm câu này vượt quá độ dài mục tiêu
      if (testSegment.length > targetSegmentLength && currentSegment) {
        segments.push(currentSegment.trim());
        currentSegment = sentence;
      } else {
        currentSegment = testSegment;
      }
    }
  }
  
  // Thêm đoạn cuối cùng
  if (currentSegment.trim()) {
    segments.push(currentSegment.trim());
  }
  
  // Double check: nếu có đoạn nào vẫn quá dài, chia tiếp
  const finalSegments = [];
  for (let seg of segments) {
    if (seg.length > SAFE_SEGMENT_LENGTH) {
      // Force split by character if still too long
      let temp = seg;
      while (temp.length > SAFE_SEGMENT_LENGTH) {
        let cutIndex = temp.lastIndexOf(" ", SAFE_SEGMENT_LENGTH);
        if (cutIndex <= 0) cutIndex = SAFE_SEGMENT_LENGTH;
        finalSegments.push(temp.slice(0, cutIndex).trim());
        temp = temp.slice(cutIndex).trim();
      }
      if (temp) finalSegments.push(temp);
    } else {
      finalSegments.push(seg);
    }
  }
  
  // Log thông tin chia đoạn
  console.log(`📊 Text length: ${textLength} chars`);
  console.log(`📊 Split into ${finalSegments.length} segments`);
  finalSegments.forEach((seg, idx) => {
    console.log(`   Segment ${idx + 1}: ${seg.length} chars`);
  });
  
  return finalSegments.length > 0 ? finalSegments : [text.trim()];
}

// Create SSML
function createSSML(text, rate = "0.92", pitch = "-3st") {
  const escapedText = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return `<speak>
    <prosody rate="${rate}" pitch="${pitch}">
      ${escapedText}
    </prosody>
  </speak>`;
}

// Get available voices
exports.getVoices = async (req, res) => {
  try {
    const [result] = await client.listVoices({ languageCode: "vi-VN" });
    const voices = result.voices.map((voice) => ({
      name: voice.name,
      languageCodes: voice.languageCodes,
      ssmlGender: voice.ssmlGender,
      naturalSampleRateHertz: voice.naturalSampleRateHertz,
    }));

    res.json({
      success: true,
      voices,
    });
  } catch (error) {
    console.error("Error getting voices:", error);
    res.status(500).json({
      success: false,
      error: "Failed to get voices",
    });
  }
};

// Process text and start TTS generation
exports.processText = async (req, res) => {
  try {
    let text = "";

    // Get text from file or body
    if (req.file) {
      text = req.file.buffer.toString("utf8");
    } else if (req.body.text) {
      text = req.body.text;
    } else {
      return res.status(400).json({
        success: false,
        error: "No text or file provided",
      });
    }

    const {
      voice = "vi-VN-Chirp3-HD-Despina",
      rate = "0.92",
      pitch = "-3st",
    } = req.body;

    // Split text into segments
    const segments = smartSplit(text);
    const sessionId = uuidv4();

    // Create session directory
    const sessionDir = path.join(__dirname, "../temp", sessionId);
    await fs.mkdir(sessionDir, { recursive: true });

    // Initialize session
    const session = {
      id: sessionId,
      totalSegments: segments.length,
      textLength: text.length,
      segments: segments.map((text, index) => ({
        index,
        text,
        status: "pending",
        audioPath: null,
        error: null,
      })),
      voice,
      rate,
      pitch,
      mergedPath: null,
      createdAt: new Date(),
    };

    sessions.set(sessionId, session);

    // Start processing segments in background
    processSegments(sessionId, segments, voice, rate, pitch, sessionDir);

    res.json({
      success: true,
      sessionId,
      totalSegments: segments.length,
      textLength: text.length,
      estimatedTime: segments.length * 2, // Rough estimate: 2 seconds per segment
      segments: segments.map((text, index) => ({
        index,
        text: text.substring(0, 100) + (text.length > 100 ? "..." : ""),
        length: text.length,
      })),
    });
  } catch (error) {
    console.error("Error processing text:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// Process segments in background
async function processSegments(
  sessionId,
  segments,
  voice,
  rate,
  pitch,
  sessionDir
) {
  const session = sessions.get(sessionId);

  for (let i = 0; i < segments.length; i++) {
    try {
      session.segments[i].status = "processing";

      const ssml = createSSML(segments[i], rate, pitch);
      const request = {
        input: { ssml },
        voice: { languageCode: "vi-VN", name: voice },
        audioConfig: { audioEncoding: "MP3" },
      };

      const [response] = await client.synthesizeSpeech(request);

      const audioPath = path.join(sessionDir, `segment_${i}.mp3`);
      await fs.writeFile(audioPath, response.audioContent, "binary");

      session.segments[i].status = "completed";
      session.segments[i].audioPath = audioPath;

      console.log(`✅ Segment ${i + 1}/${segments.length} completed`);
    } catch (error) {
      console.error(`❌ Error processing segment ${i}:`, error);
      session.segments[i].status = "error";
      session.segments[i].error = error.message;
    }
  }

  console.log(`✅ All segments processed for session ${sessionId}`);
}

// Get segment audio
exports.getSegment = async (req, res) => {
  try {
    const { sessionId, segmentIndex } = req.params;
    const session = sessions.get(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: "Session not found",
      });
    }

    const segment = session.segments[parseInt(segmentIndex)];

    if (!segment) {
      return res.status(404).json({
        success: false,
        error: "Segment not found",
      });
    }

    res.json({
      success: true,
      segment: {
        index: segment.index,
        text: segment.text,
        status: segment.status,
        error: segment.error,
      },
    });

    // If completed, also send audio file
    if (segment.status === "completed" && segment.audioPath) {
      // Client will make another request to download
    }
  } catch (error) {
    console.error("Error getting segment:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// Download segment audio
exports.downloadSegment = async (req, res) => {
  try {
    const { sessionId, segmentIndex } = req.params;
    const session = sessions.get(sessionId);

    if (!session) {
      return res.status(404).json({ success: false, error: "Session not found" });
    }

    const segment = session.segments[parseInt(segmentIndex)];

    if (segment.status !== "completed" || !segment.audioPath) {
      return res.status(400).json({ success: false, error: "Segment not ready" });
    }

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="segment_${segmentIndex}.mp3"`
    );

    const fileStream = fsSync.createReadStream(segment.audioPath);
    fileStream.pipe(res);
  } catch (error) {
    console.error("Error downloading segment:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// Merge all segments
exports.mergeSegments = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = sessions.get(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: "Session not found",
      });
    }

    // Check all segments completed
    const allCompleted = session.segments.every((s) => s.status === "completed");
    if (!allCompleted) {
      return res.status(400).json({
        success: false,
        error: "Not all segments completed",
      });
    }

    const sessionDir = path.join(__dirname, "../temp", sessionId);
    const mergedPath = path.join(sessionDir, "merged.mp3");

    // Create concat file list
    const fileListPath = path.join(sessionDir, "filelist.txt");
    const fileList = session.segments
      .map((s) => `file '${path.basename(s.audioPath)}'`)
      .join("\n");

    await fs.writeFile(fileListPath, fileList);

    // Merge using ffmpeg
    await new Promise((resolve, reject) => {
      ffmpeg()
        .input(fileListPath)
        .inputOptions(["-f concat", "-safe 0"])
        .outputOptions(["-c copy"])
        .output(mergedPath)
        .on("end", resolve)
        .on("error", reject)
        .run();
    });

    session.mergedPath = mergedPath;

    res.json({
      success: true,
      message: "Segments merged successfully",
    });
  } catch (error) {
    console.error("Error merging segments:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// Download merged audio
exports.downloadMerged = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = sessions.get(sessionId);

    if (!session || !session.mergedPath) {
      return res.status(404).json({
        success: false,
        error: "Merged file not found",
      });
    }

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="merged_audio.mp3"`
    );

    const fileStream = fsSync.createReadStream(session.mergedPath);
    fileStream.pipe(res);
  } catch (error) {
    console.error("Error downloading merged:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

// Get session status
exports.getStatus = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = sessions.get(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        error: "Session not found",
      });
    }

    const completedCount = session.segments.filter(
      (s) => s.status === "completed"
    ).length;

    res.json({
      success: true,
      sessionId: session.id,
      totalSegments: session.totalSegments,
      completedSegments: completedCount,
      progress: Math.round((completedCount / session.totalSegments) * 100),
      segments: session.segments.map((s) => ({
        index: s.index,
        status: s.status,
        text: s.text.substring(0, 50) + "...",
        hasAudio: s.audioPath !== null,
      })),
      merged: session.mergedPath !== null,
    });
  } catch (error) {
    console.error("Error getting status:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};