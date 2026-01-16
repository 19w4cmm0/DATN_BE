const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const textController = require('../controllers/text.controller');

// Upload text or file
router.post('/upload', upload.single('file'), textController.uploadText);

router.post('/analyzeText', upload.single('file'), textController.analyzeText);
// Get all docs for user (no content to reduce payload)
router.get('/getByUser', textController.getTextsByUser);
// Update content
router.put('/:id', textController.updateText);

// Get by id
router.get('/:id', textController.getTextById);

// Delete by id
router.delete('/:id', textController.deleteText);

module.exports = router;
