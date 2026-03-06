import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function saveFile(file: File, directory: string): Promise<string> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // Create directory if it doesn't exist
  const uploadDir = path.join(process.cwd(), 'uploads', directory);
  await mkdir(uploadDir, { recursive: true });

  // Generate unique filename with timestamp
  const timestamp = Date.now();
  const filename = `${timestamp}-${file.name}`;
  const filepath = path.join(uploadDir, filename);

  await writeFile(filepath, buffer);
  return filepath;
}
