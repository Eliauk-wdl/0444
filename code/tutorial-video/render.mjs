import path from 'node:path';
import fs from 'node:fs';
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';

const root = process.cwd();
const output = path.join(root, 'output');
fs.mkdirSync(output, {recursive: true});
const browserExecutable = process.env.CHROME_PATH || undefined;
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.tsx'), publicDir: path.join(root, 'public')});
const id = process.argv.includes('--2k') ? 'Tutorial2K' : 'Tutorial1080p';
const composition = await selectComposition({serveUrl, id, browserExecutable});
const base = {serveUrl, composition, browserExecutable, chromiumOptions: {gl: 'angle'}};

if (process.argv.includes('--stills')) {
  for (const seconds of [2, 18, 40, 71, 79, 120, 138]) {
    await renderStill({...base, frame: Math.round(seconds*30), imageFormat: 'png', output: path.join(output, `check-${seconds}.png`)});
    console.log(`Checked ${seconds}s`);
  }
} else {
  const preview = process.argv.includes('--preview');
  let bucket = -1;
  const destination = path.join(output, `${id}${preview ? '-10s' : ''}.mp4`);
  await renderMedia({...base, codec: 'h264', crf: 18, pixelFormat: 'yuv420p', concurrency: 3,
    frameRange: preview ? [0, 299] : undefined,
    outputLocation: destination,
    onProgress: ({progress}) => {const value = Math.floor(progress*10); if (value !== bucket) {bucket=value; console.log(`${Math.round(progress*100)}%`);}}
  });
  console.log(destination);
}
