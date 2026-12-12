// Run with `node scripts/generate-home-card-images.mjs` after npm ci.
// Static variants use Next's existing Sharp installation; no runtime service.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

for (const name of ['home-cleaning', 'move-out-cleaning', 'office-cleaning', 'window-cleaning']) {
  const source = fileURLToPath(new URL(`../public/service-cards/${name}.webp`, import.meta.url));
  for (const width of [480, 768]) {
    const output = fileURLToPath(new URL(`../public/service-cards/${name}-${width}.webp`, import.meta.url));
    await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(output);
  }
}
