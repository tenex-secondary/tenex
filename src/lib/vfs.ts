import { Volume } from 'memfs';

// Create an in-memory file system
const volume = new Volume();

// VFS interface
export interface VFS {
  readFile(path: string): string | null;
  writeFile(path: string, content: string): void;
  deleteFile(path: string): void;
  listFiles(dir: string): string[];
  exists(path: string): boolean;
}

export const vfs: VFS = {
  readFile(path: string): string | null {
    try {
      return volume.readFileSync(path, 'utf8') as string;
    } catch {
      return null;
    }
  },
  writeFile(path: string, content: string): void {
    volume.writeFileSync(path, content);
  },
  deleteFile(path: string): void {
    volume.unlinkSync(path);
  },
  listFiles(dir: string): string[] {
    try {
      return volume.readdirSync(dir) as string[];
    } catch {
      return [];
    }
  },
  exists(path: string): boolean {
    try {
      volume.statSync(path);
      return true;
    } catch {
      return false;
    }
  },
};

export default vfs;