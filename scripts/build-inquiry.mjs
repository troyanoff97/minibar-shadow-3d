import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { birthday, packages } from '../src/config/menu.ts';

await mkdir('dist/api', { recursive: true });
await copyFile('server/inquiry.php', 'dist/api/inquiry.php');
await writeFile('dist/api/rates.json', JSON.stringify({ packages, birthday }));
