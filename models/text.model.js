const mongoose = require("mongoose");

const TextSchema = new mongoose.Schema({
  userId: String,
  name: String,
  fileName: String,
  content: String,
  gcsUrl: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Text = mongoose.model("Text", TextSchema, "text");

module.exports = Text;