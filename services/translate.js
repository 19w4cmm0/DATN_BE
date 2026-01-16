// const translate = require('google-translate-api');

// async function translateContent(text) {
//   try {
//     const result = await translate(text, { to: 'vi' });
//     return result.text;
//   } catch (error) {
//     console.error('Translation error:', error);
//     return text; // Trả về nguyên văn nếu lỗi
//   }
// }

// module.exports = { translateContent };
const translate = require('@vitalets/google-translate-api');

async function translateContent(contentId) {
  try {
    // Find the content by ID
    const content = await require('../models/chapter.model').findById(contentId);
    if (!content || !content.text) {
      throw new Error('Content not found or empty text');
    }

    // const result = await translate(content.text, { to: 'vi' });
    // content.translatedText = result.text;
    await content.save();
    return content.text;
  } catch (error) {
    console.error('Translation error:', error);
    throw error; // Propagate error to handle it in the route
  }
}

module.exports = { translateContent };