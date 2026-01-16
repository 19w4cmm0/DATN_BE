const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema({
    novelId: String,
    userId: String,
    text: String,
    translatedText: String,
    audioPath: String,
    imagePaths: [String],
    videoPath: String,
    previewUrl: String, // URL để xem trước video
    youtubeUrl: String,
    status: { type: String, default: 'pending', enum: ['pending', 'preview', 'approved', 'uploaded', 'error', 'waiting_tts', 'ready_audio', 'ready_video'] },
    createdAt: { type: Date, default: Date.now },
    error: String,
    vbeeTaskId: String,
    vbeeTaskIds: [String],
    videoTitle: String,
    chapterNumber: Number,
    description: String,
    audioPath: { type: String },
    aspectRatio: String,
    duration: Number,
    novelTitle: String,

})

const Chapter = mongoose.model('Chapter', chapterSchema, 'chapter');

module.exports = Chapter;