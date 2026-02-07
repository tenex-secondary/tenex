import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { RefreshCw, ExternalLink, Smartphone, Monitor, Tablet, Maximize2, X, Play, AlertCircle, Terminal, Server, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWebContainer } from "@/hooks/useWebContainer";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface FileNode {
  id: string;
  name: string;
  type: "file" | "folder";
  content?: string;
  children?: FileNode[];
}

interface LivePreviewProps {
  code: string;
  files?: FileNode[];
  language?: string;
  fileName?: string;
  className?: string;
  autoRefresh?: boolean;
  autoRefreshDelay?: number;
  onClose?: () => void;
}

type DeviceSize = "mobile" | "tablet" | "desktop" | "full";
type PreviewMode = "preview" | "terminal";

const deviceSizes: Record<DeviceSize, { width: string; label: string; icon: React.ComponentType<{ className?: string }> }> = {
  mobile: { width: "375px", label: "Mobile", icon: Smartphone },
  tablet: { width: "768px", label: "Tablet", icon: Tablet },
  desktop: { width: "1024px", label: "Desktop", icon: Monitor },
  full: { width: "100%", label: "Full", icon: Maximize2 },
};

// Helper to extract component name from code
const extractComponentName = (code: string): string => {
  // Try export default function ComponentName
  const exportDefaultFunc = code.match(/export\s+default\s+function\s+(\w+)/);
  if (exportDefaultFunc) return exportDefaultFunc[1];
  
  // Try const ComponentName = ... then export default ComponentName
  const exportDefaultName = code.match(/export\s+default\s+(\w+)\s*;?\s*$/m);
  if (exportDefaultName && exportDefaultName[1] !== 'function') return exportDefaultName[1];
  
  // Try function ComponentName (capitalized = component)
  const funcMatch = code.match(/function\s+([A-Z]\w*)\s*\(/);
  if (funcMatch) return funcMatch[1];
  
  // Try const ComponentName = () => or const ComponentName = function
  const constMatch = code.match(/const\s+([A-Z]\w*)\s*=\s*(?:\([^)]*\)\s*=>|function)/);
  if (constMatch) return constMatch[1];
  
  // Try const ComponentName: React.FC
  const fcMatch = code.match(/const\s+([A-Z]\w*)\s*:\s*(?:React\.)?FC/);
  if (fcMatch) return fcMatch[1];
  
  return 'App';
};

// Helper to clean up React/TypeScript code for browser preview
const processReactCode = (code: string): string => {
  let processed = code;
  
  // Remove TypeScript type-only imports
  processed = processed.replace(/import\s+type\s+\{[^}]*\}\s+from\s+['"][^'"]*['"];?\s*\n?/g, '');
  
  // Remove React imports (React is provided globally in preview)
  // Handle: import React from 'react'
  processed = processed.replace(/import\s+React\s+from\s+['"]react['"];?\s*\n?/g, '');
  // Handle: import * as React from 'react'
  processed = processed.replace(/import\s+\*\s+as\s+React\s+from\s+['"]react['"];?\s*\n?/g, '');
  // Handle: import React, { useState, ... } from 'react'
  processed = processed.replace(/import\s+React\s*,\s*\{[^}]*\}\s+from\s+['"]react['"];?\s*\n?/g, '');
  // Handle: import { useState, useEffect, ... } from 'react'
  processed = processed.replace(/import\s+\{[^}]*\}\s+from\s+['"]react['"];?\s*\n?/g, '');
  // Handle: import ReactDOM from 'react-dom' or 'react-dom/client'
  processed = processed.replace(/import\s+(?:\{[^}]*\}|ReactDOM|\*\s+as\s+ReactDOM)\s+from\s+['"]react-dom(?:\/client)?['"];?\s*\n?/g, '');
  
  // Remove path alias imports (@/...) - these won't work in browser
  processed = processed.replace(/import\s+(?:\{[^}]*\}|[^{}\s]+|\*\s+as\s+\w+)\s+from\s+['"]@\/[^'"]*['"];?\s*\n?/g, '');
  
  // Remove CSS imports
  processed = processed.replace(/import\s+['"][^'"]*\.(?:css|scss|sass|less)['"];?\s*\n?/g, '');
  
  // Remove relative imports (components, utils, etc.) - these won't work in browser
  // But keep the code functional by not breaking if imports are referenced
  processed = processed.replace(/import\s+(?:\{[^}]*\}|[^{}\s]+|\*\s+as\s+\w+)\s+from\s+['"]\.\.?\/[^'"]*['"];?\s*\n?/g, '');
  
  // Remove interface definitions (handle multi-line)
  processed = processed.replace(/interface\s+\w+\s*(?:extends\s+[^{]+)?\{[\s\S]*?\}\s*\n?/g, '');
  
  // Remove type aliases
  processed = processed.replace(/type\s+\w+\s*=\s*(?:[^;]|;(?=\s*[|&]))+;\s*\n?/g, '');
  
  // Remove TypeScript generic type parameters from function declarations
  processed = processed.replace(/(<[A-Z]\w*(?:\s+extends\s+[^>]+)?(?:\s*,\s*[A-Z]\w*(?:\s+extends\s+[^>]+)?)*>)(?=\s*\()/g, '');
  
  // Remove type annotations - be more careful not to break JSX
  // Match : Type but not in JSX context (not after < or in className=)
  processed = processed.replace(/(?<![<])\s*:\s*(?:React\.)?(?:FC|FunctionComponent|ComponentType)(?:<[^>]*>)?(?=\s*[=,)])/g, '');
  processed = processed.replace(/(?<=\([\w\s,]*\w)\s*:\s*(?:string|number|boolean|any|void|null|undefined|object|never|unknown)(?:\[\])?(?:\s*\|\s*(?:string|number|boolean|any|void|null|undefined|object|never|unknown)(?:\[\])?)*(?=\s*[,)=])/g, '');
  processed = processed.replace(/(?<=\([\w\s,]*\w)\s*:\s*[A-Z]\w*(?:\[\])?(?:\s*\|\s*[A-Z]\w*(?:\[\])?)*(?=\s*[,)=])/g, '');
  
  // Remove 'as Type' assertions
  processed = processed.replace(/\s+as\s+(?:const|[A-Z]\w*)(?:\[\])?/g, '');
  
  // Remove export default but keep the function/const
  processed = processed.replace(/export\s+default\s+/g, '');
  // Remove named exports
  processed = processed.replace(/export\s+(?!default)/g, '');
  
  // Clean up multiple empty lines
  processed = processed.replace(/\n{3,}/g, '\n\n');
  
  return processed.trim();
};

// Check if project has a package.json (indicates full-stack project)
const hasPackageJson = (files: FileNode[]): boolean => {
  const find = (nodes: FileNode[]): boolean => {
    for (const node of nodes) {
      if (node.type === 'file' && node.name === 'package.json') return true;
      if (node.children && find(node.children)) return true;
    }
    return false;
  };
  return find(files);
};

// Check if project has backend files (server.js, api folder, etc.)
const hasBackendCode = (files: FileNode[]): boolean => {
  const backendIndicators = ['server.js', 'server.ts', 'index.js', 'index.ts', 'app.js', 'app.ts'];
  const backendFolders = ['api', 'server', 'backend', 'routes'];
  
  const find = (nodes: FileNode[], inBackendFolder = false): boolean => {
    for (const node of nodes) {
      if (node.type === 'folder' && backendFolders.includes(node.name.toLowerCase())) {
        if (node.children && find(node.children, true)) return true;
      }
      if (node.type === 'file') {
        if (backendIndicators.includes(node.name)) return true;
        if (inBackendFolder && (node.name.endsWith('.js') || node.name.endsWith('.ts'))) return true;
      }
      if (node.children && find(node.children, inBackendFolder)) return true;
    }
    return false;
  };
  return find(files);
};

export const LivePreview = ({ 
  code, 
  files = [],
  language = "react", 
  fileName = "App.tsx", 
  className,
  autoRefresh = true,
  autoRefreshDelay = 800,
  onClose
}: LivePreviewProps) => {
  const [previewKey, setPreviewKey] = useState(0);
  const [deviceSize, setDeviceSize] = useState<DeviceSize>("full");
  const [isLoading, setIsLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isAutoRefreshEnabled, setIsAutoRefreshEnabled] = useState(autoRefresh);
  const [previewMode, setPreviewMode] = useState<PreviewMode>("preview");
  const [useWebContainerMode, setUseWebContainerMode] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousCodeRef = useRef<string>(code);
  const terminalRef = useRef<HTMLDivElement>(null);
  const hasInitializedRef = useRef(false);

  // WebContainer hook
  const webContainer = useWebContainer({
    onServerReady: (url) => {
      setPreviewError(null);
      setIsLoading(false);
    },
    onError: (error) => {
      setPreviewError(error);
      setIsLoading(false);
    },
  });

  // Determine if we should use WebContainer (has package.json or backend code)
  const shouldUseWebContainer = useMemo(() => {
    return hasPackageJson(files) || hasBackendCode(files);
  }, [files]);

  // Auto-scroll terminal to bottom
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [webContainer.logs]);

  // Helper to find all CSS content from files
  const getAllCssContent = useCallback((): string => {
    const cssFiles: string[] = [];
    const findCss = (nodes: FileNode[]) => {
      nodes.forEach(node => {
        if (node.type === 'file' && (node.name.endsWith('.css') || node.name.endsWith('.scss')) && node.content) {
          cssFiles.push(node.content);
        }
        if (node.children) findCss(node.children);
      });
    };
    findCss(files);
    return cssFiles.join('\n');
  }, [files]);

  // Helper to find main App/entry file
  const getMainAppCode = useCallback((): string => {
    // First try to find App.tsx/jsx in files
    let appContent = '';
    const findApp = (nodes: FileNode[]) => {
      nodes.forEach(node => {
        if (node.type === 'file') {
          if ((node.name === 'App.tsx' || node.name === 'App.jsx' || node.name === 'App.js') && node.content) {
            appContent = node.content;
          }
        }
        if (node.children) findApp(node.children);
      });
    };
    
    if (files.length > 0) {
      findApp(files);
    }
    
    // If no App file found, use the current code
    if (!appContent) {
      appContent = code;
    }
    
    // If content is empty or too short, return a placeholder component
    if (!appContent || appContent.trim().length < 20) {
      return `function App() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center text-gray-400">
        <p>Start coding to see your preview</p>
      </div>
    </div>
  );
}`;
    }
    
    return appContent;
  }, [files, code]);

  // Auto-refresh when code changes (with debounce) - for simple HTML preview mode
  useEffect(() => {
    if (!isAutoRefreshEnabled || useWebContainerMode) return;
    
    // Only refresh if code actually changed
    if (code === previousCodeRef.current) return;
    previousCodeRef.current = code;

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      setPreviewKey(prev => prev + 1);
    }, autoRefreshDelay);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [code, isAutoRefreshEnabled, autoRefreshDelay, useWebContainerMode]);

  // Update file in WebContainer when code changes
  useEffect(() => {
    if (!useWebContainerMode || !webContainer.isReady || !webContainer.serverUrl) return;
    
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      try {
        // Determine file path based on fileName
        let filePath = fileName;
        if (!filePath.startsWith('/')) {
          filePath = `/src/${fileName}`;
        }
        await webContainer.writeFile(filePath, code);
        // Vite HMR should pick up the change automatically
      } catch (error) {
        console.error('Failed to update file:', error);
      }
    }, autoRefreshDelay);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [code, useWebContainerMode, webContainer.isReady, webContainer.serverUrl, fileName, autoRefreshDelay]);

  // Also refresh when files change (simple mode)
  useEffect(() => {
    if (!isAutoRefreshEnabled || useWebContainerMode) return;
    
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      setPreviewKey(prev => prev + 1);
    }, autoRefreshDelay);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [files, isAutoRefreshEnabled, autoRefreshDelay, useWebContainerMode]);

  // Start WebContainer when mode is enabled
  const startWebContainer = useCallback(async () => {
    // Check support first
    const supportInfo = webContainer.getSupportInfo();
    if (!supportInfo.supported) {
      setPreviewError(supportInfo.reason || 'WebContainer is not supported in this environment');
      setUseWebContainerMode(false);
      return;
    }
    
    setIsLoading(true);
    setPreviewError(null);
    setUseWebContainerMode(true);
    setPreviewMode("terminal"); // Show terminal during setup
    hasInitializedRef.current = true;

    try {
      const success = await webContainer.setupProject(files);
      if (!success) {
        // Error should already be set by the hook
        if (!webContainer.error) {
          setPreviewError('Failed to setup project in WebContainer. Check the terminal for details.');
        }
      } else {
        // Switch to preview mode once setup is done
        setPreviewMode("preview");
      }
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : 'Failed to start WebContainer');
    }
    // Loading will be set to false when server-ready event fires
  }, [files, webContainer]);

  // Refresh for WebContainer mode
  const refreshWebContainer = useCallback(async () => {
    if (!webContainer.isReady) return;
    
    setIsLoading(true);
    try {
      await webContainer.mountFiles(files);
      // Vite HMR will pick up changes
      setPreviewKey(prev => prev + 1);
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : 'Failed to refresh');
    } finally {
      setTimeout(() => setIsLoading(false), 500);
    }
  }, [files, webContainer]);

  const refreshPreview = useCallback(() => {
    if (useWebContainerMode) {
      refreshWebContainer();
    } else {
      setIsLoading(true);
      setPreviewError(null);
      setPreviewKey(prev => prev + 1);
      setTimeout(() => setIsLoading(false), 300);
    }
  }, [useWebContainerMode, refreshWebContainer]);

  const openInNewTab = useCallback(() => {
    if (useWebContainerMode && webContainer.serverUrl) {
      window.open(webContainer.serverUrl, '_blank');
    } else {
      const html = generatePreviewHTML();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }, [useWebContainerMode, webContainer.serverUrl]);

  const isHTML = fileName.endsWith('.html');
  const isPython = fileName.endsWith('.py');
  const isJSON = fileName.endsWith('.json');

  const generatePreviewHTML = useCallback((): string => {
    // For HTML files, return as-is
    if (isHTML) {
      return code;
    }

    // For Python/JSON, show code preview (can't run these in browser)
    if (isPython || isJSON) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { 
      font-family: 'JetBrains Mono', 'Fira Code', monospace; 
      background: #1e1e1e; 
      color: #d4d4d4; 
      padding: 20px; 
      margin: 0;
    }
    pre { 
      white-space: pre-wrap; 
      word-wrap: break-word; 
      margin: 0;
      line-height: 1.6;
    }
    .header {
      background: #2d2d2d;
      padding: 10px 15px;
      border-radius: 8px 8px 0 0;
      font-size: 12px;
      color: #888;
      border: 1px solid #444;
      border-bottom: none;
    }
    .code-block {
      background: #1e1e1e;
      padding: 15px;
      border-radius: 0 0 8px 8px;
      border: 1px solid #444;
    }
  </style>
</head>
<body>
  <div class="header">${fileName} - ${isPython ? 'Python' : 'JSON'} (Preview Only)</div>
  <div class="code-block">
    <pre>${code.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
  </div>
</body>
</html>`;
    }

    // React/JSX preview
    const mainAppCode = getMainAppCode();
    const allCss = getAllCssContent();
    const processedCode = processReactCode(mainAppCode);
    const componentName = extractComponentName(mainAppCode);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/react@18/umd/react.development.js" crossorigin></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js" crossorigin></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body { 
      margin: 0; 
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    #root { min-height: 100vh; }
    
    /* Project CSS */
    ${allCss}
    
    /* Error styles */
    .preview-error { 
      padding: 24px; 
      background: linear-gradient(135deg, #1e1b2e 0%, #0d0f14 100%);
      color: #f87171; 
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      min-height: 100vh;
    }
    .preview-error h3 {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 16px 0;
      font-size: 16px;
      color: #fbbf24;
    }
    .preview-error pre { 
      background: rgba(248, 113, 113, 0.1); 
      padding: 16px; 
      border-radius: 8px; 
      overflow-x: auto;
      font-size: 13px;
      line-height: 1.5;
      border: 1px solid rgba(248, 113, 113, 0.2);
      white-space: pre-wrap;
      word-break: break-word;
    }
    .preview-error .hint {
      margin-top: 16px;
      padding: 12px;
      background: rgba(96, 165, 250, 0.1);
      border-radius: 8px;
      color: #60a5fa;
      font-size: 13px;
      line-height: 1.5;
    }
    .preview-error .hint strong {
      color: #93c5fd;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel" data-presets="react">
    const { useState, useEffect, useCallback, useMemo, useRef, createContext, useContext, Fragment, memo, forwardRef, lazy, Suspense } = React;
    
    // Mock common hooks and utilities
    const useNavigate = () => (path) => console.log('Navigate to:', path);
    const useLocation = () => ({ pathname: '/', search: '', hash: '' });
    const useParams = () => ({});
    const Link = ({ to, children, className, ...props }) => 
      React.createElement('a', { href: to || '#', className, onClick: (e) => { e.preventDefault(); console.log('Link to:', to); }, ...props }, children);
    
    // Mock cn utility (classnames merger)
    const cn = (...classes) => classes.filter(Boolean).join(' ');
    
    // Mock toast
    const toast = (opts) => console.log('Toast:', opts);
    const useToast = () => ({ toast });
    
    // Error boundary component
    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
      }
      static getDerivedStateFromError(error) {
        return { hasError: true, error };
      }
      componentDidCatch(error, errorInfo) {
        this.setState({ errorInfo });
        console.error('Preview Error:', error, errorInfo);
      }
      render() {
        if (this.state.hasError) {
          return React.createElement('div', { className: 'preview-error' },
            React.createElement('h3', null, '⚠️ Runtime Error'),
            React.createElement('pre', null, this.state.error?.message || 'Unknown error'),
            this.state.error?.stack && React.createElement('pre', { style: { marginTop: '8px', fontSize: '11px', opacity: 0.7 } }, 
              this.state.error.stack.split('\\n').slice(0, 5).join('\\n')
            ),
            React.createElement('div', { className: 'hint' }, 
              React.createElement('strong', null, 'Tips:'), ' Check your component logic, ensure all variables are defined, and verify JSX syntax.'
            )
          );
        }
        return this.props.children;
      }
    }
    
    try {
      // User component code
      ${processedCode}
      
      // Check if component exists
      if (typeof ${componentName} === 'undefined') {
        throw new Error('Component "${componentName}" is not defined. Make sure your component is exported correctly.');
      }
      
      // Render the component
      const root = ReactDOM.createRoot(document.getElementById('root'));
      root.render(
        React.createElement(ErrorBoundary, null,
          React.createElement(${componentName})
        )
      );
    } catch (error) {
      console.error('Preview Compilation Error:', error);
      
      // Show helpful error message
      const errorMessage = error.message || 'Unknown error';
      const isComponentUndefined = errorMessage.includes('is not defined');
      const isSyntaxError = error.name === 'SyntaxError' || errorMessage.includes('Unexpected');
      
      document.getElementById('root').innerHTML = \`
        <div class="preview-error">
          <h3>⚠️ \${error.name || 'Compilation Error'}</h3>
          <pre>\${errorMessage}</pre>
          <div class="hint">
            <strong>Common fixes:</strong><br/>
            \${isSyntaxError ? '• Check for missing brackets, quotes, or semicolons<br/>' : ''}
            \${isComponentUndefined ? '• Make sure you have "export default function ComponentName()" in your code<br/>' : ''}
            • Ensure all JSX tags are properly closed<br/>
            • Remove TypeScript-specific syntax (interfaces, types)<br/>
            • Check that imports don't reference local files
          </div>
        </div>
      \`;
    }
    }
  </script>
</body>
</html>`;
  }, [code, fileName, isHTML, isPython, isJSON, getMainAppCode, getAllCssContent]);

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Preview Content */}
      <div className="flex-1 bg-background overflow-hidden flex flex-col">
        {/* Terminal Panel (WebContainer mode) */}
        {useWebContainerMode && previewMode === "terminal" && (
          <div className="flex-1 bg-[#1e1e1e] overflow-hidden">
            <div 
              ref={terminalRef}
              className="h-full overflow-auto p-3 font-mono text-xs text-gray-300"
            >
              {webContainer.logs.length === 0 ? (
                <div className="text-gray-500">Terminal output will appear here...</div>
              ) : (
                webContainer.logs.map((log, i) => (
                  <div key={i} className="whitespace-pre-wrap break-all leading-5">
                    {log}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Preview Frame */}
        {(previewMode === "preview" || !useWebContainerMode) && (
          <div className="flex-1 overflow-auto flex justify-center">
            <div
              className={cn(
                "h-full transition-all duration-300",
                deviceSize !== "full" && "border-x border-border shadow-lg"
              )}
              style={{ width: deviceSizes[deviceSize].width, maxWidth: "100%" }}
            >
              {/* Loading State */}
              {isLoading ? (
                <div className="w-full h-full flex items-center justify-center bg-background">
                  <div className="text-center">
                    <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-zinc-400" />
                    <p className="text-muted-foreground text-sm">
                      {useWebContainerMode 
                        ? webContainer.isInstalling 
                          ? 'Installing dependencies...' 
                          : webContainer.isBooting 
                            ? 'Booting WebContainer...'
                            : 'Starting dev server...'
                        : 'Loading preview...'
                      }
                    </p>
                    {useWebContainerMode && webContainer.logs.length > 0 && (
                      <p className="text-muted-foreground text-xs mt-2 max-w-xs truncate">
                        {webContainer.logs[webContainer.logs.length - 1]}
                      </p>
                    )}
                  </div>
                </div>
              ) : previewError ? (
                /* Error State */
                <div className="w-full h-full flex items-center justify-center bg-background">
                  <div className="text-center p-6 max-w-md">
                    <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Preview Error</h3>
                    <p className="text-muted-foreground mb-4 text-sm">{previewError}</p>
                    <div className="flex gap-2 justify-center">
                      <Button variant="outline" size="sm" onClick={refreshPreview}>
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Try Again
                      </Button>
                      {useWebContainerMode && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setPreviewMode("terminal")}
                        >
                          <Terminal className="w-4 h-4 mr-2" />
                          View Logs
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ) : useWebContainerMode ? (
                /* WebContainer Preview */
                webContainer.serverUrl ? (
                  <iframe
                    ref={iframeRef}
                    key={previewKey}
                    src={webContainer.serverUrl}
                    className="w-full h-full border-0 bg-white"
                    title="Live Preview"
                    sandbox="allow-scripts allow-modals allow-forms allow-popups allow-same-origin"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-background">
                    <div className="text-center p-6">
                      <Server className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">Waiting for Server</h3>
                      <p className="text-muted-foreground text-sm mb-4">
                        The dev server is starting up...
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setPreviewMode("terminal")}
                      >
                        <Terminal className="w-4 h-4 mr-2" />
                        View Terminal
                      </Button>
                    </div>
                  </div>
                )
              ) : (
                /* Simple HTML Preview */
                <iframe
                  ref={iframeRef}
                  key={previewKey}
                  srcDoc={generatePreviewHTML()}
                  className="w-full h-full border-0 bg-white"
                  title="Live Preview"
                  sandbox="allow-scripts allow-modals allow-forms allow-popups allow-same-origin"
                  onLoad={() => setIsLoading(false)}
                  onError={() => {
                    setIsLoading(false);
                    setPreviewError('Failed to load preview');
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LivePreview;
