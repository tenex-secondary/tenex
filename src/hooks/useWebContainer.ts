import { useState, useEffect, useRef, useCallback } from 'react';
import { WebContainer } from '@webcontainer/api';

interface FileNode {
  id: string;
  name: string;
  type: "file" | "folder";
  content?: string;
  children?: FileNode[];
}

interface WebContainerState {
  instance: WebContainer | null;
  isBooting: boolean;
  isReady: boolean;
  isInstalling: boolean;
  isRunning: boolean;
  serverUrl: string | null;
  error: string | null;
  logs: string[];
  isSupported: boolean;
}

interface UseWebContainerOptions {
  onServerReady?: (url: string) => void;
  onLog?: (log: string) => void;
  onError?: (error: string) => void;
}

// Check if WebContainer is supported in this browser/environment
const checkWebContainerSupport = (): { supported: boolean; reason?: string } => {
  // Check for SharedArrayBuffer (required for WebContainer)
  if (typeof SharedArrayBuffer === 'undefined') {
    return { 
      supported: false, 
      reason: 'SharedArrayBuffer is not available. Your server needs to send these headers:\n' +
              '• Cross-Origin-Embedder-Policy: require-corp\n' +
              '• Cross-Origin-Opener-Policy: same-origin'
    };
  }
  
  // Check for service worker support
  if (!('serviceWorker' in navigator)) {
    return { supported: false, reason: 'Service Workers are not supported in this browser.' };
  }
  
  // Check for a secure context
  if (!window.isSecureContext) {
    return { supported: false, reason: 'WebContainer requires a secure context (HTTPS or localhost).' };
  }
  
  return { supported: true };
};

// Singleton state - persists across all hook instances
let globalWebContainer: WebContainer | null = null;
let globalServerUrl: string | null = null;
let bootPromise: Promise<WebContainer | null> | null = null;
let globalLogs: string[] = [];
let subscribers: Set<(state: Partial<WebContainerState>) => void> = new Set();
let supportCheck = checkWebContainerSupport();

// Notify all subscribers of state changes
const notifySubscribers = (state: Partial<WebContainerState>) => {
  subscribers.forEach(cb => cb(state));
};

// Add log and notify
const addGlobalLog = (log: string) => {
  globalLogs = [...globalLogs.slice(-100), log];
  notifySubscribers({ logs: globalLogs });
};

// Create a minimal package.json for React projects
const createMinimalPackageJson = () => JSON.stringify({
  name: "preview-app",
  version: "1.0.0",
  type: "module",
  scripts: {
    dev: "vite",
    build: "vite build",
    preview: "vite preview"
  },
  dependencies: {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  devDependencies: {
    "@vitejs/plugin-react": "^4.0.0",
    "vite": "^5.0.0"
  }
}, null, 2);

// Create vite.config.js
const createViteConfig = () => `
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3000,
    strictPort: false,
  }
});
`;

// Create index.html
const createIndexHtml = () => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Preview</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;

// Create main.jsx
const createMainJsx = () => `
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;

export function useWebContainer(options: UseWebContainerOptions = {}) {
  const [state, setState] = useState<WebContainerState>({
    instance: globalWebContainer,
    isBooting: false,
    isReady: !!globalWebContainer,
    isInstalling: false,
    isRunning: !!globalServerUrl,
    serverUrl: globalServerUrl,
    error: null,
    logs: globalLogs,
    isSupported: supportCheck.supported,
  });

  const optionsRef = useRef(options);
  optionsRef.current = options;

  // Subscribe to global state changes
  useEffect(() => {
    const handleStateChange = (newState: Partial<WebContainerState>) => {
      setState(prev => ({ ...prev, ...newState }));
      
      if (newState.serverUrl) {
        optionsRef.current.onServerReady?.(newState.serverUrl);
      }
      if (newState.error) {
        optionsRef.current.onError?.(newState.error);
      }
    };

    subscribers.add(handleStateChange);
    
    // Sync with current global state
    setState(prev => ({
      ...prev,
      instance: globalWebContainer,
      isReady: !!globalWebContainer,
      serverUrl: globalServerUrl,
      isRunning: !!globalServerUrl,
      logs: globalLogs,
    }));

    return () => {
      subscribers.delete(handleStateChange);
    };
  }, []);

  const addLog = useCallback((log: string) => {
    addGlobalLog(log);
    optionsRef.current.onLog?.(log);
  }, []);

  // Boot WebContainer (singleton)
  const boot = useCallback(async (): Promise<WebContainer | null> => {
    // Already have an instance
    if (globalWebContainer) {
      setState(prev => ({ ...prev, instance: globalWebContainer, isReady: true }));
      return globalWebContainer;
    }

    // Already booting - wait for it
    if (bootPromise) {
      addLog('Waiting for existing boot process...');
      return bootPromise;
    }

    // Start booting
    bootPromise = (async () => {
      try {
        setState(prev => ({ ...prev, isBooting: true, error: null }));
        notifySubscribers({ isBooting: true, error: null });
        addLog('Booting WebContainer...');

        const wc = await WebContainer.boot();
        globalWebContainer = wc;

        // Listen for server-ready event
        wc.on('server-ready', (port: number, url: string) => {
          addLog(`Server ready on port ${port}: ${url}`);
          globalServerUrl = url;
          notifySubscribers({ serverUrl: url, isRunning: true });
        });

        // Listen for errors
        wc.on('error', (error: Error) => {
          addLog(`WebContainer error: ${error.message}`);
          notifySubscribers({ error: error.message });
        });

        addLog('WebContainer booted successfully');
        notifySubscribers({
          instance: wc,
          isBooting: false,
          isReady: true,
        });

        return wc;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to boot WebContainer';
        
        // Check for the specific "too many instances" error
        if (message.includes('Unable to create more instances') || message.includes('already booted')) {
          addLog('WebContainer already exists - reusing...');
          // Try to get existing instance (this shouldn't happen with proper singleton)
          if (globalWebContainer) {
            notifySubscribers({ isBooting: false, isReady: true, instance: globalWebContainer });
            return globalWebContainer;
          }
        }
        
        addLog(`Boot error: ${message}`);
        notifySubscribers({
          isBooting: false,
          error: message,
        });
        bootPromise = null;
        return null;
      }
    })();

    return bootPromise;
  }, [addLog]);

  // Convert FileNode tree to WebContainer file system format
  const convertToWebContainerFS = useCallback((files: FileNode[]): Record<string, any> => {
    const result: Record<string, any> = {};

    const processNode = (node: FileNode, parentPath: string = '') => {
      const path = parentPath ? `${parentPath}/${node.name}` : node.name;

      if (node.type === 'file') {
        // Set the file at the correct nested path
        const parts = path.split('/');
        let current = result;
        
        for (let i = 0; i < parts.length - 1; i++) {
          if (!current[parts[i]]) {
            current[parts[i]] = { directory: {} };
          }
          current = current[parts[i]].directory;
        }
        
        current[parts[parts.length - 1]] = {
          file: { contents: node.content || '' }
        };
      } else if (node.type === 'folder' && node.children) {
        // Process folder
        const parts = path.split('/');
        let current = result;
        
        for (let i = 0; i < parts.length; i++) {
          if (!current[parts[i]]) {
            current[parts[i]] = { directory: {} };
          }
          current = current[parts[i]].directory;
        }

        node.children.forEach(child => processNode(child, path));
      }
    };

    files.forEach(node => processNode(node));
    return result;
  }, []);

  // Mount files to WebContainer
  const mountFiles = useCallback(async (files: FileNode[]) => {
    const wc = globalWebContainer || await boot();
    if (!wc) throw new Error('WebContainer not available');

    const fsTree = convertToWebContainerFS(files);
    await wc.mount(fsTree);
    addLog('Files mounted successfully');
  }, [boot, convertToWebContainerFS, addLog]);

  // Write a single file
  const writeFile = useCallback(async (path: string, content: string) => {
    const wc = globalWebContainer;
    if (!wc) throw new Error('WebContainer not booted');

    // Ensure directory exists
    const dir = path.substring(0, path.lastIndexOf('/'));
    if (dir) {
      try {
        await wc.fs.mkdir(dir, { recursive: true });
      } catch {
        // Directory might already exist
      }
    }

    await wc.fs.writeFile(path, content);
  }, []);

  // Run a command
  const runCommand = useCallback(async (
    command: string,
    args: string[] = [],
    options: { cwd?: string } = {}
  ): Promise<number> => {
    const wc = globalWebContainer;
    if (!wc) throw new Error('WebContainer not booted');

    addLog(`$ ${command} ${args.join(' ')}`);
    
    const process = await wc.spawn(command, args, options);

    // Stream output
    process.output.pipeTo(new WritableStream({
      write(data) {
        addLog(data);
      }
    }));

    const exitCode = await process.exit;
    return exitCode;
  }, [addLog]);

  // Install dependencies
  const installDependencies = useCallback(async () => {
    const wc = globalWebContainer;
    if (!wc) throw new Error('WebContainer not booted');

    setState(prev => ({ ...prev, isInstalling: true }));
    notifySubscribers({ isInstalling: true });
    addLog('Installing dependencies...');

    try {
      const exitCode = await runCommand('npm', ['install']);
      
      if (exitCode !== 0) {
        throw new Error(`npm install failed with exit code ${exitCode}`);
      }

      addLog('Dependencies installed successfully');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Install failed';
      addLog(`Install error: ${message}`);
      setState(prev => ({ ...prev, error: message }));
      notifySubscribers({ error: message });
      return false;
    } finally {
      setState(prev => ({ ...prev, isInstalling: false }));
      notifySubscribers({ isInstalling: false });
    }
  }, [runCommand, addLog]);

  // Start dev server
  const startDevServer = useCallback(async (script: string = 'dev') => {
    const wc = globalWebContainer;
    if (!wc) throw new Error('WebContainer not booted');

    setState(prev => ({ ...prev, isRunning: true, serverUrl: null }));
    notifySubscribers({ isRunning: true, serverUrl: null });
    addLog(`Starting ${script} server...`);

    try {
      // Don't await - the server runs continuously
      const process = await wc.spawn('npm', ['run', script]);

      process.output.pipeTo(new WritableStream({
        write(data) {
          addLog(data);
        }
      }));

      // The server-ready event will update the URL
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to start server';
      addLog(`Server error: ${message}`);
      setState(prev => ({ ...prev, error: message, isRunning: false }));
      notifySubscribers({ error: message, isRunning: false });
      return false;
    }
  }, [addLog]);

  // Setup a complete project (mount, install, run)
  const setupProject = useCallback(async (
    files: FileNode[],
    options: { script?: string; skipInstall?: boolean } = {}
  ) => {
    // Check if WebContainer is supported first
    if (!supportCheck.supported) {
      const errorMsg = supportCheck.reason || 'WebContainer is not supported in this environment';
      addLog(`Error: ${errorMsg}`);
      setState(prev => ({ ...prev, error: errorMsg }));
      notifySubscribers({ error: errorMsg });
      return false;
    }

    try {
      // Clear logs and errors
      globalLogs = [];
      setState(prev => ({ ...prev, error: null, serverUrl: null, logs: [] }));
      notifySubscribers({ error: null, serverUrl: null, logs: [] });

      addLog('Starting WebContainer setup...');

      // Boot if needed
      const wc = globalWebContainer || await boot();
      if (!wc) throw new Error('Failed to boot WebContainer');

      addLog('WebContainer ready. Preparing project files...');

      // Check if we have essential files, create them if missing
      let hasPackageJson = false;
      let hasIndexHtml = false;
      let hasMainFile = false;
      let hasViteConfig = false;
      let appFileContent = '';
      
      const checkFiles = (nodes: FileNode[], path = '') => {
        for (const node of nodes) {
          const fullPath = path ? `${path}/${node.name}` : node.name;
          if (node.type === 'file') {
            if (node.name === 'package.json') hasPackageJson = true;
            if (node.name === 'index.html') hasIndexHtml = true;
            if (node.name === 'main.jsx' || node.name === 'main.tsx') hasMainFile = true;
            if (node.name === 'vite.config.js' || node.name === 'vite.config.ts') hasViteConfig = true;
            if (node.name === 'App.tsx' || node.name === 'App.jsx' || node.name === 'App.js') {
              appFileContent = node.content || '';
            }
          }
          if (node.children) checkFiles(node.children, fullPath);
        }
      };
      checkFiles(files);

      // Mount user's files first
      await mountFiles(files);
      addLog('User files mounted');

      // Create missing essential files for a React project
      if (!hasPackageJson) {
        addLog('Creating package.json...');
        await wc.fs.writeFile('/package.json', createMinimalPackageJson());
      }

      if (!hasViteConfig) {
        addLog('Creating vite.config.js...');
        await wc.fs.writeFile('/vite.config.js', createViteConfig());
      }

      if (!hasIndexHtml) {
        addLog('Creating index.html...');
        await wc.fs.writeFile('/index.html', createIndexHtml());
      }

      // Ensure src directory exists
      try {
        await wc.fs.mkdir('/src', { recursive: true });
      } catch { /* ignore */ }

      if (!hasMainFile) {
        addLog('Creating src/main.jsx...');
        await wc.fs.writeFile('/src/main.jsx', createMainJsx());
      }

      // If no App file, create a default one
      if (!appFileContent) {
        addLog('Creating src/App.jsx...');
        const defaultApp = `
import React from 'react';

export default function App() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">
          Hello, World! 🚀
        </h1>
        <p className="text-xl text-zinc-400">
          Your app is running
        </p>
      </div>
    </div>
  );
}
`;
        await wc.fs.writeFile('/src/App.jsx', defaultApp);
      } else {
        // Write the user's App file
        await wc.fs.writeFile('/src/App.jsx', appFileContent);
      }

      addLog('Project structure ready');

      if (!options.skipInstall) {
        // Install dependencies
        const installed = await installDependencies();
        if (!installed) return false;

        // Start dev server
        await startDevServer(options.script || 'dev');
      }

      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Setup failed';
      addLog(`Setup error: ${message}`);
      setState(prev => ({ ...prev, error: message }));
      notifySubscribers({ error: message });
      return false;
    }
  }, [boot, mountFiles, installDependencies, startDevServer, addLog]);

  // Get support info
  const getSupportInfo = useCallback(() => {
    return supportCheck;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Don't destroy the container - it's a singleton
      // Just clean up any listeners if needed
    };
  }, []);

  return {
    ...state,
    boot,
    mountFiles,
    writeFile,
    runCommand,
    installDependencies,
    startDevServer,
    setupProject,
    getSupportInfo,
    clearLogs: useCallback(() => {
      globalLogs = [];
      setState(prev => ({ ...prev, logs: [] }));
      notifySubscribers({ logs: [] });
    }, []),
  };
}

// Export a function to reset the WebContainer (for testing or recovery)
export const resetWebContainer = () => {
  globalWebContainer = null;
  globalServerUrl = null;
  bootPromise = null;
  globalLogs = [];
  notifySubscribers({
    instance: null,
    isBooting: false,
    isReady: false,
    isInstalling: false,
    isRunning: false,
    serverUrl: null,
    error: null,
    logs: [],
  });
};

export type { FileNode, WebContainerState };
