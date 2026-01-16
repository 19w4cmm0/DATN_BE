const mongoose = require('mongoose');


const novelSchema = new mongoose.Schema({
    title: String,
    userId: String,
    thumbnail: String,
    description: String,
    name: String,
    chapter: {
        type: Number,
        default: 0
    }
})

const Novel = mongoose.model('Novel', novelSchema, 'novel');
module.exports = Novel;