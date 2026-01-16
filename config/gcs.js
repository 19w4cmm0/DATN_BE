const { Storage } = require('@google-cloud/storage');

const storage = new Storage({
  keyFilename: process.env.GCS_KEYFILE,
  projectId: process.env.GCS_PROJECT_ID,
});

module.exports = storage.bucket(process.env.GCS_BUCKET_NAME);
