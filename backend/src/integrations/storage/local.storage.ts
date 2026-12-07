import { createReadStream } from 'node:fs';
import type { ReadStream } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { env } from '../../config/env.js';

export const STORAGE_PROVIDER = 'local';

const root = path.resolve(env.UPLOAD_DIR);
const KEY_PATTERN = /^[A-Za-z0-9-]+\/[A-Za-z0-9-]+$/;

// Key se asli path banata hai, aur pakka karta hai ki wo uploads folder ke andar hi rahe
function resolvePath(key: string): string {
  if (!KEY_PATTERN.test(key)) throw new Error('Invalid storage key.');
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error('Invalid storage key.');
  return full;
}

// File save karta hai aur uski random key lautata hai. File ka asli naam kabhi disk par nahi jaata.
export async function saveFile(agencyId: string, data: Buffer): Promise<string> {
  const key = `${agencyId}/${randomUUID()}`;
  const full = resolvePath(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data, { flag: 'wx', mode: 0o600 });
  return key;
}

export function readFileStream(key: string): ReadStream {
  return createReadStream(resolvePath(key));
}

export async function removeFile(key: string): Promise<void> {
  try {
    await unlink(resolvePath(key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}