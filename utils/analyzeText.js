// const natural = require("natural");

// async function analyzeText(text) {
//   // 👇 chỉ import franc bên trong hàm, khi thực sự cần
//   const { franc } = await import("franc");

//   function getLanguageName(code) {
//     const langMap = {
//       eng: "English",
//       vie: "Vietnamese",
//       spa: "Spanish",
//       fra: "French",
//       deu: "German",
//       ita: "Italian",
//       jpn: "Japanese",
//       kor: "Korean",
//       cmn: "Chinese",
//       rus: "Russian",
//       ara: "Arabic",
//       por: "Portuguese",
//       hin: "Hindi",
//     };
//     return langMap[code] || code;
//   }

//   if (!text || typeof text !== "string") {
//     return {
//       wordCount: 0,
//       estimatedAudioDuration: 0,
//       topWords: { single: [], bigrams: [], trigrams: [] },
//       languages: [],
//       specialCharacters: [],
//       abbreviations: [],
//       measurementUnits: [],
//     };
//   }

//   //   const tokenizer = new natural.WordTokenizer();
//   //   const words = tokenizer.tokenize(text.toLowerCase());
//   // Bỏ dòng này: const tokenizer = new natural.WordTokenizer();
//   const words = text
//     .toLowerCase()
//     .replace(/[.,!?;:"“”(){}[\]<>]/g, " ")
//     .split(/\s+/)
//     .filter((w) => w.length > 0);

//   const wordCount = words.length;
//   const estimatedAudioDuration = Math.ceil((wordCount / 150) * 60);

//   const wordFreq = {};
//   words.forEach((word) => {
//     wordFreq[word] = (wordFreq[word] || 0) + 1;
//   });

//   const topSingleWords = Object.entries(wordFreq)
//     .sort((a, b) => b[1] - a[1])
//     .slice(0, 50)
//     .map(([word, count]) => ({ word, count }));

//   const bigrams = [];
//   for (let i = 0; i < words.length - 1; i++) {
//     bigrams.push(`${words[i]} ${words[i + 1]}`);
//   }
//   const bigramFreq = {};
//   bigrams.forEach((b) => (bigramFreq[b] = (bigramFreq[b] || 0) + 1));
//   const topBigrams = Object.entries(bigramFreq)
//     .sort((a, b) => b[1] - a[1])
//     .slice(0, 50)
//     .map(([phrase, count]) => ({ phrase, count }));

//   const trigrams = [];
//   for (let i = 0; i < words.length - 2; i++) {
//     trigrams.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
//   }
//   const trigramFreq = {};
//   trigrams.forEach((t) => (trigramFreq[t] = (trigramFreq[t] || 0) + 1));
//   const topTrigrams = Object.entries(trigramFreq)
//     .sort((a, b) => b[1] - a[1])
//     .slice(0, 50)
//     .map(([phrase, count]) => ({ phrase, count }));

//   const sentences = text
//     .split(/(?<=[.!?])\s+/)
//     .filter((s) => s.trim().length > 0);
//   const languageDetection = {};
//   for (const sentence of sentences) {
//     const lang = franc(sentence, { minLength: 1 });
//     if (lang && lang !== "und") {
//       languageDetection[lang] = (languageDetection[lang] || 0) + 1;
//     }
//   }

//   const totalSentences = sentences.length || 1;
//   const languages = Object.entries(languageDetection).map(([code, count]) => ({
//     code,
//     name: getLanguageName(code),
//     count,
//     percentage: ((count / totalSentences) * 100).toFixed(2),
//   }));

//   const specialCharRegex = /[^a-zA-Z0-9\s\u00C0-\u024F\u1E00-\u1EFF]/g;
//   const specialChars = text.match(specialCharRegex) || [];
//   const specialCharFreq = {};
//   specialChars.forEach(
//     (ch) => (specialCharFreq[ch] = (specialCharFreq[ch] || 0) + 1)
//   );
//   const specialCharacters = Object.entries(specialCharFreq)
//     .map(([char, count]) => ({ char, count }))
//     .sort((a, b) => b.count - a.count);

//   const abbrevRegex = /(?<![A-ZÀ-Ỹ])[A-Z0-9]{2,}(?![a-zà-ỹ])/g;
//   const abbrevs = text.match(abbrevRegex) || [];
//   const abbrevFreq = {};
//    abbrevs.forEach((a) => {
//     // Bỏ qua số thuần túy
//     if (!/^\d+$/.test(a)) {
//       abbrevFreq[a] = (abbrevFreq[a] || 0) + 1;
//     }
//   });
//   const abbreviations = Object.entries(abbrevFreq)
//     .map(([abbrev, count]) => ({ abbrev, count }))
//     .sort((a, b) => b.count - a.count);

//   const unitRegex =
//     /\b\d+\.?\d*\s*(kg|g|mg|lb|oz|km|m|cm|mm|mi|ft|in|l|ml|gal|°C|°F|K|mph|kmh|ms|s|min|h|day|week|month|year)\b/gi;
//   const units = text.match(unitRegex) || [];
//   const unitFreq = {};
//   units.forEach(
//     (u) => (unitFreq[u.toLowerCase()] = (unitFreq[u.toLowerCase()] || 0) + 1)
//   );
//   const measurementUnits = Object.entries(unitFreq)
//     .map(([unit, count]) => ({ unit, count }))
//     .sort((a, b) => b.count - a.count);

//   return {
//     wordCount,
//     estimatedAudioDuration,
//     topWords: {
//       single: topSingleWords,
//       bigrams: topBigrams,
//       trigrams: topTrigrams,
//     },
//     languages,
//     specialCharacters,
//     abbreviations,
//     measurementUnits,
//   };
// }

// module.exports = analyzeText;
const natural = require("natural");

async function analyzeText(text) {
  const { franc } = await import("franc");

  function getLanguageName(code) {
    const langMap = {
      eng: "English",
      vie: "Vietnamese",
      spa: "Spanish",
      fra: "French",
      deu: "German",
      ita: "Italian",
      jpn: "Japanese",
      kor: "Korean",
      cmn: "Chinese",
      rus: "Russian",
      ara: "Arabic",
      por: "Portuguese",
      hin: "Hindi",
    };
    return langMap[code] || code;
  }

  if (!text || typeof text !== "string") {
    return {
      wordCount: 0,
      estimatedAudioDuration: 0,
      topWords: { single: [], bigrams: [], trigrams: [] },
      languages: [],
      specialCharacters: [],
      abbreviations: [],
      measurementUnits: [],
    };
  }

  // ✅ GIỮ NGUYÊN CHỮ HOA/THƯỜNG - không toLowerCase()
  let words = text
    .replace(/[.,!?;:(){}[\]<>]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);
  
  // Loại bỏ tất cả các loại dấu ngoặc kép ở đầu và cuối mỗi từ
  words = words
    .map(w => w.replace(/^["""'''`]+|["""'''`]+$/g, ""))
    .filter((w) => w.length > 0)
    // ✅ Loại bỏ "từ" chỉ chứa ký tự đặc biệt (không có chữ cái hoặc số)
    .filter((w) => /[a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF]/.test(w));

  const wordCount = words.length;
  const estimatedAudioDuration = Math.ceil((wordCount / 160) * 60);

  // ✅ PHÂN BIỆT CASE: "Word" khác "word" khác "WORD"
  const wordFreq = {};
  words.forEach((word) => {
    wordFreq[word] = (wordFreq[word] || 0) + 1;
  });

  const topSingleWords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50)
    .map(([word, count]) => ({ word, count }));

  // ✅ BIGRAMS - PHÂN BIỆT CASE
  const bigrams = [];
  for (let i = 0; i < words.length - 1; i++) {
    bigrams.push(`${words[i]} ${words[i + 1]}`);
  }
  const bigramFreq = {};
  bigrams.forEach((b) => (bigramFreq[b] = (bigramFreq[b] || 0) + 1));
  const topBigrams = Object.entries(bigramFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50)
    .map(([phrase, count]) => ({ phrase, count }));

  // ✅ TRIGRAMS - PHÂN BIỆT CASE
  const trigrams = [];
  for (let i = 0; i < words.length - 2; i++) {
    trigrams.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  }
  const trigramFreq = {};
  trigrams.forEach((t) => (trigramFreq[t] = (trigramFreq[t] || 0) + 1));
  const topTrigrams = Object.entries(trigramFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50)
    .map(([phrase, count]) => ({ phrase, count }));

  // Language detection
    const sentences = text
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 0);
  
  const languageDetection = {};
  
  // Phát hiện theo toàn bộ text (chính xác hơn với văn bản dài)
  if (text.length >= 20) {
    const lang = franc(text, { minLength: 15, only: ['eng', 'vie', 'cmn', 'jpn', 'kor', 'fra', 'spa', 'deu', 'ita', 'por', 'rus', 'ara', 'hin', 'tha'] });
    if (lang && lang !== "und") {
      languageDetection[lang] = 10; // Trọng số cao cho detection từ toàn bộ text
    }
  }
  
  // Phát hiện thêm các ngôn ngữ có ký tự đặc trưng (ưu tiên cao nhất)
  // Tiếng Trung (CJK characters)
  const chineseChars = text.match(/[\u4e00-\u9fff]/g);
  if (chineseChars && chineseChars.length >= 2) {
    languageDetection["cmn"] = (languageDetection["cmn"] || 0) + Math.ceil(chineseChars.length / 2);
  }
  
  // Tiếng Nhật (Hiragana/Katakana)
  const japaneseChars = text.match(/[\u3040-\u309f\u30a0-\u30ff]/g);
  if (japaneseChars && japaneseChars.length >= 2) {
    languageDetection["jpn"] = (languageDetection["jpn"] || 0) + Math.ceil(japaneseChars.length / 2);
  }
  
  // Tiếng Hàn (Hangul)
  const koreanChars = text.match(/[\uac00-\ud7af]/g);
  if (koreanChars && koreanChars.length >= 2) {
    languageDetection["kor"] = (languageDetection["kor"] || 0) + Math.ceil(koreanChars.length / 2);
  }
  
  // Tiếng Việt (có dấu đặc trưng)
  const vietnameseChars = text.match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi);
  if (vietnameseChars && vietnameseChars.length >= 3) {
    languageDetection["vie"] = (languageDetection["vie"] || 0) + Math.ceil(vietnameseChars.length / 3);
  }
  
  // Lọc chỉ giữ ngôn ngữ có trọng số đủ cao (>= 2)
  const filteredLanguages = Object.entries(languageDetection).filter(([_, count]) => count >= 2);

  const totalCount = filteredLanguages.reduce((sum, [_, count]) => sum + count, 0) || 1;
  const languages = filteredLanguages
    .map(([code, count]) => ({
      code,
      name: getLanguageName(code),
      count,
      percentage: ((count / totalCount) * 100).toFixed(2),
    }))
    .sort((a, b) => b.count - a.count);

  // Special characters
  const specialCharRegex = /[^a-zA-Z0-9\s\u00C0-\u024F\u1E00-\u1EFF]/g;
  const specialChars = text.match(specialCharRegex) || [];
  const specialCharFreq = {};
  specialChars.forEach(
    (ch) => (specialCharFreq[ch] = (specialCharFreq[ch] || 0) + 1)
  );
  const specialCharacters = Object.entries(specialCharFreq)
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count);

  // Abbreviations
  const abbrevRegex = /(?<![A-ZÀ-Ỹ])[A-Z0-9]{2,}(?![a-zà-ỹ])/g;
  const abbrevs = text.match(abbrevRegex) || [];
  const abbrevFreq = {};
  abbrevs.forEach((a) => {
    // Bỏ qua số thuần túy
    if (!/^\d+$/.test(a)) {
      abbrevFreq[a] = (abbrevFreq[a] || 0) + 1;
    }
  });
  const abbreviations = Object.entries(abbrevFreq)
    .map(([abbrev, count]) => ({ abbrev, count }))
    .sort((a, b) => b.count - a.count);

  // Measurement units
  const unitRegex =
    /\b(\d+(?:[.,]\d+)?)\s+(kg|g|mg|lb|oz|km|m|cm|mm|mi|ft|in|ml|gal|°C|°F|K|mph|kmh|ms|min|h|day|week|month|year)(?=\s|[.,;:!?]|$)/gi;
  const units = text.match(unitRegex) || [];
  const unitFreq = {};
  units.forEach(
    (u) => (unitFreq[u.toLowerCase().trim()] = (unitFreq[u.toLowerCase().trim()] || 0) + 1)
  );
  const measurementUnits = Object.entries(unitFreq)
    .map(([unit, count]) => ({ unit, count }))
    .sort((a, b) => b.count - a.count);

  return {
    wordCount,
    estimatedAudioDuration,
    topWords: {
      single: topSingleWords,
      bigrams: topBigrams,
      trigrams: topTrigrams,
    },
    languages,
    specialCharacters,
    abbreviations,
    measurementUnits,
  };
}

module.exports = analyzeText;