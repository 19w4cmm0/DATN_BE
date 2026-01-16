const axios = require("axios");
const Content = require("../models/chapter.model");

const createSynthesis = async (contentId) => {
  try {
    const content = await Content.findById(contentId);
    if (!content) throw new Error("Content not found");
    if (!content.text) throw new Error("No text available for synthesis");

    const token =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpYXQiOjE3NTgxNjA4NDV9.70xLC2qRRHoXgP_xZkgo4oL2OOBbybixoElSUKk1Qk8";
    const appId = "e27f6d0e-cce5-4b6d-bc8d-d6fba2125faf";
    const callbackUrl = "https://90c98a52d6de.ngrok-free.app/api/vbee/callback"; // URL để nhận thông báo từ Vbee
    const response = await axios({
      method: "POST",
      url: "https://vbee.vn/api/v1/tts",
      data: {
        voice_code: "hn_female_ngochuyen_full_48k-fhg",
        speed_rate: "1.0",
        input_text: content.text,
        app_id: appId,
        callback_url: callbackUrl,
      },
      headers: {
        Authorization: `Bearer ${token}`,
      },
      timeout: 120000,
    });
    console.log(response);
    // Lưu request_id để dùng khi callback
    if (response.data && response.data.result.request_id) {
      const requestId = response.data.result.request_id;
      content.vbeeTaskId = requestId;
      content.status = "pending";
      await content.save();
      return requestId;
    } else {
      throw new Error("No request_id returned from Vbee");
    }
  } catch (err) {
    await Content.findByIdAndUpdate(contentId, {
      status: "error",
      error: err.message,
    });
    throw err;
  }
};
// const createSynthesis = async (contentId, textPart) => {
//   try {
//     const content = await Content.findById(contentId);
//     if (!content) throw new Error("Content not found");
//     if (!textPart) throw new Error("No text provided for synthesis");

//     const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpYXQiOjE3NTgxNjA4NDV9.70xLC2qRRHoXgP_xZkgo4oL2OOBbybixoElSUKk1Qk8";
//     const appId = "e27f6d0e-cce5-4b6d-bc8d-d6fba2125faf";
//     const callbackUrl = "https://90c98a52d6de.ngrok-free.app/api/vbee/callback";

//     const response = await axios({
//       method: "POST",
//       url: "https://vbee.vn/api/v1/tts",
//       data: {
//         voice_code: "hn_female_ngochuyen_full_48k-fhg",
//         speed_rate: "1.0",
//         input_text: textPart,
//         app_id: appId,
//         callback_url: callbackUrl,
//       },
//       headers: { Authorization: `Bearer ${token}` },
//       timeout: 120000,
//     });
//     console.log(response);
//     if (response.data && response.data.result.request_id) {
//       return response.data.result.request_id;
//     } else {
//       throw new Error("No request_id returned from Vbee");
//     }
//   } catch (err) {
//     await Content.findByIdAndUpdate(contentId, {
//       status: "error",
//       error: err.message,
//     });
//     throw err;
//   }
// };


module.exports = { createSynthesis };

