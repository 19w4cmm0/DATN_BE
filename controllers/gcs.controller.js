const { Storage } = require("@google-cloud/storage");

exports.gcs = async (req, res) => {
  const storage = new Storage({
    keyFilename: process.env.GCS_KEYFILE, // đường dẫn đến key JSON
  });
  console.log("GCS_KEYFILE:", process.env.GCS_KEYFILE);
  const bucketName = "textbk"; // tên bucket của bạn

   try {
    const { filename } = req.query; // ví dụ: texts/myfile.txt
    const filePath = `texts/${filename}`; 
    const options = {
      version: "v4",
      action: "read",
      expires: Date.now() + 5 * 60 * 1000, // 5 phút
    };

    const [url] = await storage
      .bucket(bucketName)
      .file(filePath)
      .getSignedUrl(options);

    res.json({ signedUrl: url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};
