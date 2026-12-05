import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const source = join(fileURLToPath(new URL('.', import.meta.url)), 'entry.png');
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const destination = join(outputDir, 'entry.png');

let sourceSize: number;
try {
  const info = statSync(source);
  if (!info.isFile()) throw new Error('source is not a regular file');
  sourceSize = info.size;
} catch (error) {
  throw new Error(`Cannot access source image ${source}: ${String(error)}`);
}

try {
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(source, destination);
} catch (error) {
  throw new Error(`Cannot copy source image to ${destination}: ${String(error)}`);
}

const copiedSize = statSync(destination).size;
if (copiedSize !== sourceSize) throw new Error(`Copy size mismatch: source ${sourceSize}, destination ${copiedSize}`);
if (copiedSize > 1024 * 1024) throw new Error(`Copied PNG exceeds 1 MiB: ${copiedSize} bytes`);
const header = readFileSync(destination);
if (!header.equals(readFileSync(source))) throw new Error('Copied image differs from source');
if (header.length < 33 || !header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) throw new Error('Copied image is missing a complete PNG header');
if (header.readUInt32BE(8) !== 13 || header.toString('ascii', 12, 16) !== 'IHDR') throw new Error('Copied PNG has an invalid IHDR chunk');
const width = header.readUInt32BE(16), height = header.readUInt32BE(20);
if (width !== 1024 || height !== 1024) throw new Error(`Copied PNG must be 1024x1024; got ${width}x${height}`);
console.log(`Verified and copied ${source} to ${destination}: ${copiedSize} bytes, 1024x1024 PNG`);
