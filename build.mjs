import { mkdir, copyFile, cp } from 'node:fs/promises';

await mkdir('out/assets', { recursive: true });
await Promise.all([
  copyFile('index.html', 'out/index.html'),
  copyFile('styles.css', 'out/styles.css'),
  copyFile('app.js', 'out/app.js')
]);
await cp('assets', 'out/assets', { recursive: true });
console.log('MODO reference-inspired static site built in ./out');
