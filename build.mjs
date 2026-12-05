import { mkdir, copyFile } from 'node:fs/promises';

await mkdir('out', { recursive: true });
await Promise.all([
  copyFile('index.html', 'out/index.html'),
  copyFile('styles.css', 'out/styles.css'),
  copyFile('app.js', 'out/app.js')
]);
console.log('MODO static site built in ./out');
