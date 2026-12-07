import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { birthday, packages } from '../src/config/menu.ts';

await mkdir('dist/api', { recursive: true });
for (const file of ['inquiry.php', 'telegram.php', 'team.php']) {
  await copyFile('server/' + file, 'dist/api/' + file);
}
await writeFile('dist/api/rates.json', JSON.stringify({ packages, birthday }));
