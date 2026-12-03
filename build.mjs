import { mkdir, copyFile } from 'node:fs/promises';
await mkdir('out', { recursive: true });
await copyFile('index.html', 'out/index.html');
console.log('MODO static build created in ./out');
