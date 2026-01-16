function splitText(text, maxLength = 1800) {
  const sentences = text.split(/(?<=[.!?。！？])\s+/); 
  let chunks = [];
  let current = "";

  for (const sentence of sentences) {
    if ((current + " " + sentence).length > maxLength) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current += " " + sentence;
    }
  }
  if (current) chunks.push(current.trim());

  return chunks;
}

module.exports = { splitText };
