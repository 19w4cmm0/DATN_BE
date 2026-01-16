const { google } = require('googleapis');
const fs = require('fs');
const { OAuth2 } = google.auth;

async function uploadToYouTube(videoPath, title, description) {
  const oauth2Client = new OAuth2(
    'YOUR_CLIENT_ID',
    'YOUR_CLIENT_SECRET',
    'http://localhost:5000/oauth2callback'
  );

  // Cần thiết lập OAuth token trước (thủ công lần đầu)
  oauth2Client.setCredentials({ refresh_token: 'YOUR_REFRESH_TOKEN' });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  const response = await youtube.videos.insert({
    part: 'snippet,status',
    requestBody: {
      snippet: { title, description, tags: ['review truyện', 'AI'], categoryId: '22' },
      status: { privacyStatus: 'public' },
    },
    media: { body: fs.createReadStream(videoPath) },
  });

  return `https://youtube.com/watch?v=${response.data.id}`;
}

module.exports = { uploadToYouTube };