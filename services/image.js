const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const path = require('path');

async function generateImages(text) {
  const prompt = text && text.trim() ? text : 'A magical forest, fantasy style';
  const outputPath = path.join('uploads', `image_${Date.now()}.png`);

  const cmd = [
    'python', 'python/generate_image.py',
    `--prompt="${prompt.replace(/"/g, '\\"')}"`,
    `--out="${outputPath}"`,
    '--steps=25',
    '--guidance=7.0',
    '--scheduler=dpm',
    '--width=512',
    '--height=512'
  ].join(' ');

  // Cho timeout rộng vì CPU chậm
  await execPromise(cmd, { timeout: 15 * 60 * 1000, maxBuffer: 1024 * 1024 * 10 });
  return [outputPath];
}

module.exports = { generateImages };
