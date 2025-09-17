import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

async function run() {
  const publicDir = path.resolve(__dirname, '..', 'public');
  const src = path.join(publicDir, 'background.png');
  if (!fs.existsSync(src)) {
    console.error('Source background.png not found at', src);
    process.exit(1);
  }

  const outSm = path.join(publicDir, 'background-sm.png');
  const outMd = path.join(publicDir, 'background-md.png');

  try {
    console.log('Generating', outSm, 'width=640');
    await sharp(src).resize({ width: 640 }).png({ quality: 80 }).toFile(outSm);
    console.log('Generated', outSm);

    console.log('Generating', outMd, 'width=1024');
    await sharp(src).resize({ width: 1024 }).png({ quality: 85 }).toFile(outMd);
    console.log('Generated', outMd);

    console.log('All done.');
  } catch (e) {
    console.error('Error generating backgrounds', e);
    process.exit(1);
  }
}

run();
