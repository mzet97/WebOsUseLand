import { get, set, del, clear } from 'idb-keyval';

export type StoredImageMeta = { type: 'hda' | 'cdrom'; name: string; size: number };

export async function saveSnapshot(buf: ArrayBuffer) {
  await set('vm:snapshot', buf);
}
export async function loadSnapshot(): Promise<ArrayBuffer | null> {
  return (await get<ArrayBuffer>('vm:snapshot')) ?? null;
}

export async function saveImage(buf: ArrayBuffer, meta: StoredImageMeta) {
  await set('vm:image', buf);
  await set('vm:image:meta', meta);
}
export async function loadImage(): Promise<{ buffer: ArrayBuffer; meta: StoredImageMeta } | null> {
  const buffer = await get<ArrayBuffer | undefined>('vm:image');
  const meta = await get<StoredImageMeta | undefined>('vm:image:meta');
  if (!buffer || !meta) return null;
  return { buffer, meta };
}

export async function exportImage(): Promise<Blob | null> {
  const image = await get<ArrayBuffer | undefined>('vm:image');
  if (!image) return null;
  return new Blob([image], { type: 'application/octet-stream' });
}

export async function clearStorage() {
  await clear();
}

export async function deleteSnapshot() {
  await del('vm:snapshot');
}
