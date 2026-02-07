import { useCallback, useState } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { FileNode } from "@/components/ide/FileTreeItem";
import { toast } from "sonner";

interface PageType {
  id: string;
  name: string;
  content: string;
}

export function useProjectDownload() {
  const [isDownloading, setIsDownloading] = useState(false);

  const addFilesToZip = useCallback((zip: JSZip, files: FileNode[], basePath: string = "") => {
    for (const file of files) {
      const fullPath = basePath ? `${basePath}/${file.name}` : file.name;
      
      if (file.type === "folder" && file.children) {
        const folder = zip.folder(fullPath);
        if (folder) {
          addFilesToZip(folder, file.children, "");
        }
      } else if (file.type === "file" && file.content) {
        zip.file(fullPath, file.content);
      }
    }
  }, []);

  const downloadProject = useCallback(async (
    projectName: string,
    files: FileNode[],
    pages: PageType[]
  ) => {
    setIsDownloading(true);
    
    try {
      const zip = new JSZip();
      
      // Add all virtual files
      addFilesToZip(zip, files);
      
      // Add pages as separate files in a pages folder
      if (pages.length > 0) {
        const pagesFolder = zip.folder("src/pages");
        for (const page of pages) {
          const fileName = `${page.name.replace(/\s+/g, "")}.tsx`;
          pagesFolder?.file(fileName, page.content);
        }
      }
      
      // Add a README
      const readme = `# ${projectName}

This project was created with Tenex.

## Getting Started

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Start the development server:
\`\`\`bash
npm run dev
\`\`\`

## Project Structure

- \`src/\` - Source files
  - \`components/\` - Reusable components
  - \`hooks/\` - Custom React hooks
  - \`pages/\` - Page components
- \`index.html\` - Entry HTML file
- \`package.json\` - Project dependencies

## Built with Tenex

Visit [Tenex](https://tenex.app) to create your own projects.
`;
      zip.file("README.md", readme);
      
      // Add .gitignore
      const gitignore = `node_modules
dist
.env
.env.local
.DS_Store
`;
      zip.file(".gitignore", gitignore);
      
      // Add vite.config.ts
      const viteConfig = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
`;
      zip.file("vite.config.ts", viteConfig);
      
      // Add tsconfig.json
      const tsconfig = `{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
`;
      zip.file("tsconfig.json", tsconfig);
      
      // Generate and download
      const blob = await zip.generateAsync({ type: "blob" });
      const safeName = projectName.replace(/[^a-z0-9]/gi, "-").toLowerCase();
      saveAs(blob, `${safeName}.zip`);
      
      toast.success("Project downloaded successfully!");
    } catch (error) {
      console.error("Error downloading project:", error);
      toast.error("Failed to download project");
    } finally {
      setIsDownloading(false);
    }
  }, [addFilesToZip]);

  return { downloadProject, isDownloading };
}
