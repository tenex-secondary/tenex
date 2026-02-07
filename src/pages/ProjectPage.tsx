import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Editor, { OnMount } from "@monaco-editor/react";
import { Button } from "@/components/ui/button";
import { 
  ChevronLeft, 
  Play, 
  Plus, 
  File, 
  Layers,
  PanelLeftClose,
  PanelLeft,
  Eye,
  Code,
  Settings,
  ChevronRight,
  Loader2,
  Save,
  X,
  Command
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { FileTree } from "@/components/ide/FileTree";
import { EditorTabs, OpenTab } from "@/components/ide/EditorTabs";
import { FileNode } from "@/components/ide/FileTreeItem";
import { QuickFileOpen } from "@/components/ide/QuickFileOpen";
import { StatusBar } from "@/components/ide/StatusBar";
import { Breadcrumbs } from "@/components/ide/Breadcrumbs";
import { GoToLineDialog } from "@/components/ide/GoToLineDialog";
import { LivePreview } from "@/components/ide/LivePreview";
import { useEditorShortcuts } from "@/hooks/useEditorShortcuts";
import { ProjectActions } from "@/components/project/ProjectActions";

interface PageType {
  id: string;
  name: string;
  content: string;
}

interface SavedComponent {
  id: string;
  name: string;
  code: string;
}

const defaultCode = `import React from 'react';

export default function App() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">
          Hello, Tenex! 🚀
        </h1>
        <p className="text-xl text-zinc-400">
          Start building something amazing
        </p>
      </div>
    </div>
  );
}`;

const initialFiles: FileNode[] = [
  {
    id: "1",
    name: "src",
    type: "folder",
    children: [
      { id: "2", name: "App.tsx", type: "file", content: defaultCode },
      { id: "3", name: "index.css", type: "file", content: "/* Add your styles here */\n\nbody {\n  margin: 0;\n  padding: 0;\n}" },
      {
        id: "4",
        name: "components",
        type: "folder",
        children: [
          { id: "5", name: "Button.tsx", type: "file", content: `import React from 'react';\n\ninterface ButtonProps {\n  children: React.ReactNode;\n  onClick?: () => void;\n}\n\nexport const Button = ({ children, onClick }: ButtonProps) => {\n  return (\n    <button\n      onClick={onClick}\n      className="px-4 py-2 bg-black text-white rounded hover:bg-zinc-800"\n    >\n      {children}\n    </button>\n  );\n};` },
          { id: "6", name: "Card.tsx", type: "file", content: `import React from 'react';\n\ninterface CardProps {\n  title: string;\n  children: React.ReactNode;\n}\n\nexport const Card = ({ title, children }: CardProps) => {\n  return (\n    <div className="border rounded-lg p-4 shadow-sm">\n      <h3 className="font-semibold mb-2">{title}</h3>\n      {children}\n    </div>\n  );\n};` },
        ],
      },
      {
        id: "9",
        name: "hooks",
        type: "folder",
        children: [
          { id: "10", name: "useLocalStorage.ts", type: "file", content: `import { useState, useEffect } from 'react';\n\nexport function useLocalStorage<T>(key: string, initialValue: T) {\n  const [storedValue, setStoredValue] = useState<T>(() => {\n    try {\n      const item = window.localStorage.getItem(key);\n      return item ? JSON.parse(item) : initialValue;\n    } catch (error) {\n      return initialValue;\n    }\n  });\n\n  useEffect(() => {\n    window.localStorage.setItem(key, JSON.stringify(storedValue));\n  }, [key, storedValue]);\n\n  return [storedValue, setStoredValue] as const;\n}` },
        ],
      },
    ],
  },
  { id: "7", name: "index.html", type: "file", content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Tenex App</title>\n</head>\n<body>\n  <div id="root"></div>\n  <script type="module" src="/src/main.tsx"></script>\n</body>\n</html>` },
  { id: "8", name: "package.json", type: "file", content: `{\n  "name": "tenex-project",\n  "version": "1.0.0",\n  "scripts": {\n    "dev": "vite",\n    "build": "vite build",\n    "preview": "vite preview"\n  },\n  "dependencies": {\n    "react": "^18.2.0",\n    "react-dom": "^18.2.0"\n  }\n}` },
];

const ProjectPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  
  const [project, setProject] = useState<{ id: string; name: string } | null>(null);
  const [pages, setPages] = useState<PageType[]>([]);
  const [savedComponents, setSavedComponents] = useState<SavedComponent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [files, setFiles] = useState<FileNode[]>(initialFiles);
  const [openTabs, setOpenTabs] = useState<OpenTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | undefined>();
  
  const [code, setCode] = useState(defaultCode);
  const [showPreview, setShowPreview] = useState(true);
  const [showFileTree, setShowFileTree] = useState(true);
  const [activeTab, setActiveTab] = useState<"files" | "pages" | "components">("files");
  const [isNewPageDialogOpen, setIsNewPageDialogOpen] = useState(false);
  const [newPageName, setNewPageName] = useState("");
  const [previewKey, setPreviewKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [quickOpenOpen, setQuickOpenOpen] = useState(false);
  const [goToLineOpen, setGoToLineOpen] = useState(false);
  const [cursorPosition, setCursorPosition] = useState({ line: 1, column: 1 });
  const [recentFiles, setRecentFiles] = useState<string[]>([]);
  const editorRef = useRef<any>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [activePage, setActivePage] = useState<PageType | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && id) {
      fetchProjectData();
    }
  }, [user, id]);

  const fetchProjectData = async () => {
    try {
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (projectError) throw projectError;
      if (!projectData) {
        toast.error("Project not found");
        navigate("/dashboard");
        return;
      }

      setProject(projectData);

      const { data: pagesData, error: pagesError } = await supabase
        .from("pages")
        .select("*")
        .eq("project_id", id)
        .order("created_at", { ascending: true });

      if (pagesError) throw pagesError;

      const formattedPages = pagesData?.map(p => ({
        id: p.id,
        name: p.name,
        content: p.content,
      })) || [];

      if (formattedPages.length === 0) {
        const { data: newPage, error: createError } = await supabase
          .from("pages")
          .insert({
            project_id: id,
            user_id: user!.id,
            name: "Home",
            content: defaultCode,
          })
          .select()
          .single();

        if (!createError && newPage) {
          formattedPages.push({
            id: newPage.id,
            name: newPage.name,
            content: newPage.content,
          });
        }
      }

      setPages(formattedPages);

      const { data: componentsData, error: componentsError } = await supabase
        .from("components")
        .select("id, name, code")
        .order("created_at", { ascending: false });

      if (!componentsError) {
        setSavedComponents(componentsData || []);
      }
    } catch (error) {
      console.error("Error fetching project:", error);
      toast.error("Failed to load project");
    } finally {
      setIsLoading(false);
    }
  };

  const findFileById = useCallback((nodes: FileNode[], targetId: string): FileNode | null => {
    for (const node of nodes) {
      if (node.id === targetId) return node;
      if (node.children) {
        const found = findFileById(node.children, targetId);
        if (found) return found;
      }
    }
    return null;
  }, []);

  const updateFileContent = useCallback((nodes: FileNode[], targetId: string, content: string): FileNode[] => {
    return nodes.map(node => {
      if (node.id === targetId) {
        return { ...node, content };
      }
      if (node.children) {
        return { ...node, children: updateFileContent(node.children, targetId, content) };
      }
      return node;
    });
  }, []);

  const handleFileSelect = (node: FileNode) => {
    if (node.type === "folder") return;

    const existingTab = openTabs.find(tab => tab.id === node.id);
    if (!existingTab) {
      setOpenTabs(prev => [...prev, { id: node.id, name: node.name, type: "file" }]);
    }
    setActiveTabId(node.id);
    setCode(node.content || "");
    setActivePage(null);
    
    // Track recent files
    setRecentFiles(prev => {
      const filtered = prev.filter(id => id !== node.id);
      return [node.id, ...filtered].slice(0, 10);
    });
  };

  const handleTabClick = (tab: OpenTab) => {
    setActiveTabId(tab.id);
    
    if (tab.type === "file") {
      const file = findFileById(files, tab.id);
      if (file) {
        setCode(file.content || "");
        setActivePage(null);
      }
    } else {
      const page = pages.find(p => p.id === tab.id);
      if (page) {
        setCode(page.content);
        setActivePage(page);
      }
    }
  };

  const handleTabClose = (tabId: string) => {
    setOpenTabs(prev => prev.filter(t => t.id !== tabId));
    if (activeTabId === tabId) {
      const remaining = openTabs.filter(t => t.id !== tabId);
      if (remaining.length > 0) {
        handleTabClick(remaining[remaining.length - 1]);
      } else {
        setActiveTabId(undefined);
        setCode("");
      }
    }
  };

  const handlePageClick = (page: PageType) => {
    const existingTab = openTabs.find(tab => tab.id === page.id);
    if (!existingTab) {
      setOpenTabs(prev => [...prev, { id: page.id, name: page.name, type: "page" }]);
    }
    setActiveTabId(page.id);
    setActivePage(page);
    setCode(page.content);
  };

  // Auto-save function
  const performAutoSave = useCallback(async (pageToSave: PageType, contentToSave: string) => {
    if (!autoSaveEnabled) return;
    
    setIsAutoSaving(true);
    try {
      const { error } = await supabase
        .from("pages")
        .update({ content: contentToSave })
        .eq("id", pageToSave.id);

      if (!error) {
        setOpenTabs(prev => prev.map(t => 
          t.id === pageToSave.id ? { ...t, isDirty: false } : t
        ));
      }
    } catch (error) {
      console.error("Auto-save error:", error);
    } finally {
      setIsAutoSaving(false);
    }
  }, [autoSaveEnabled]);

  const handleCodeChange = (value: string | undefined) => {
    const newCode = value || "";
    setCode(newCode);
    
    if (activePage) {
      setPages(pages.map(p => 
        p.id === activePage.id ? { ...p, content: newCode } : p
      ));
      setOpenTabs(prev => prev.map(t => 
        t.id === activePage.id ? { ...t, isDirty: true } : t
      ));
      
      // Auto-save with debounce
      if (autoSaveEnabled) {
        if (autoSaveTimeoutRef.current) {
          clearTimeout(autoSaveTimeoutRef.current);
        }
        autoSaveTimeoutRef.current = setTimeout(() => {
          performAutoSave(activePage, newCode);
        }, 2000); // 2 second debounce
      }
    } else if (activeTabId) {
      setFiles(prev => updateFileContent(prev, activeTabId, newCode));
      setOpenTabs(prev => prev.map(t => 
        t.id === activeTabId ? { ...t, isDirty: true } : t
      ));
    }
  };

  // Cleanup auto-save timeout on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, []);

  const handleSave = async () => {
    if (activePage) {
      setIsSaving(true);
      try {
        const { error } = await supabase
          .from("pages")
          .update({ content: code })
          .eq("id", activePage.id);

        if (error) throw error;
        setOpenTabs(prev => prev.map(t => 
          t.id === activePage.id ? { ...t, isDirty: false } : t
        ));
        toast.success("Page saved!");
      } catch (error) {
        console.error("Error saving page:", error);
        toast.error("Failed to save page");
      } finally {
        setIsSaving(false);
      }
    } else {
      setOpenTabs(prev => prev.map(t => 
        t.id === activeTabId ? { ...t, isDirty: false } : t
      ));
      toast.success("File saved locally!");
    }
  };

  const handleCreatePage = async () => {
    if (!newPageName.trim()) {
      toast.error("Please enter a page name");
      return;
    }

    if (!user || !id) return;

    setIsCreatingPage(true);
    try {
      const pageContent = `// ${newPageName} page content\n\nexport default function ${newPageName.replace(/\s/g, '')}() {\n  return (\n    <div>\n      <h1>${newPageName}</h1>\n    </div>\n  );\n}`;

      const { data, error } = await supabase
        .from("pages")
        .insert({
          project_id: id,
          user_id: user.id,
          name: newPageName,
          content: pageContent,
        })
        .select()
        .single();

      if (error) throw error;

      const newPage: PageType = {
        id: data.id,
        name: data.name,
        content: data.content,
      };

      setPages([...pages, newPage]);
      setNewPageName("");
      setIsNewPageDialogOpen(false);
      handlePageClick(newPage);
      toast.success("Page created!");
    } catch (error) {
      console.error("Error creating page:", error);
      toast.error("Failed to create page");
    } finally {
      setIsCreatingPage(false);
    }
  };

  const handleRunPreview = () => {
    setPreviewKey(prev => prev + 1);
    toast.success("Preview updated!");
  };

  const insertComponent = (component: SavedComponent) => {
    const insertCode = `\n// Inserted: ${component.name}\n${component.code}\n`;
    setCode(prev => prev + insertCode);
    toast.success(`${component.name} inserted!`);
  };

  const generatePreviewHTML = () => {
    // Get the current active code
    const activeCode = code || defaultCode;
    
    // Determine the language/type
    const fileName = getActiveFileName();
    const isHTML = fileName.endsWith('.html');
    const isCSS = fileName.endsWith('.css');
    const isPython = fileName.endsWith('.py');
    const isJSON = fileName.endsWith('.json');
    
    // For HTML files, return as-is
    if (isHTML) {
      return activeCode;
    }
    
    // For CSS files, wrap in HTML
    if (isCSS) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${activeCode}</style>
</head>
<body>
  <div class="preview-container">
    <h1>CSS Preview</h1>
    <p>Your CSS styles are applied to this page.</p>
    <button class="btn">Sample Button</button>
    <div class="card">
      <h2>Sample Card</h2>
      <p>This is a sample card to preview your styles.</p>
    </div>
  </div>
</body>
</html>`;
    }
    
    // For Python/JSON, show code preview
    if (isPython || isJSON) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { 
      font-family: 'JetBrains Mono', monospace; 
      background: #1e1e1e; 
      color: #d4d4d4; 
      padding: 20px; 
      margin: 0;
    }
    pre { 
      white-space: pre-wrap; 
      word-wrap: break-word; 
      margin: 0;
      line-height: 1.5;
    }
    .header {
      background: #2d2d2d;
      padding: 10px 15px;
      border-radius: 8px 8px 0 0;
      margin-bottom: 0;
      font-size: 12px;
      color: #888;
    }
    .code-block {
      background: #1e1e1e;
      padding: 15px;
      border-radius: 0 0 8px 8px;
      border: 1px solid #333;
      border-top: none;
    }
  </style>
</head>
<body>
  <div class="header">${fileName} - ${isPython ? 'Python' : 'JSON'} (Preview Only)</div>
  <div class="code-block">
    <pre>${activeCode.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
  </div>
</body>
</html>`;
    }
    
    // For React/JSX/TSX code, try to render it
    // Remove export statements and extract component name
    let processedCode = activeCode
      .replace(/export\s+default\s+/g, '')
      .replace(/export\s+/g, '');
    
    // Extract the main component name from the code
    const functionMatch = processedCode.match(/function\s+(\w+)\s*\(/);
    const constMatch = processedCode.match(/const\s+(\w+)\s*=\s*\(/);
    const componentName = functionMatch?.[1] || constMatch?.[1] || 'App';
    
    // Escape special characters for template literal
    const escapedCode = processedCode
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\$/g, '\\$');
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/react@18/umd/react.development.js" crossorigin></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js" crossorigin></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; }
    .error-container { 
      padding: 20px; 
      background: #fee2e2; 
      color: #dc2626; 
      font-family: monospace;
      white-space: pre-wrap;
      border-radius: 8px;
      margin: 20px;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel" data-presets="react">
    const { useState, useEffect, useCallback, useMemo, useRef } = React;
    
    try {
      ${processedCode}
      
      // Render the component
      const root = ReactDOM.createRoot(document.getElementById('root'));
      root.render(React.createElement(${componentName}));
    } catch (error) {
      console.error('Preview Error:', error);
      document.getElementById('root').innerHTML = \`
        <div class="error-container">
          <strong>Preview Error:</strong>
          <pre>\${error.message}</pre>
          <p style="margin-top: 10px; font-size: 12px; color: #888;">Check your code syntax and try again.</p>
        </div>
      \`;
    }
  </script>
</body>
</html>`;
  };

  const getActiveFileName = () => {
    const activeTab = openTabs.find(t => t.id === activeTabId);
    return activeTab?.name || "Untitled";
  };

  const getFileLanguage = (filename: string) => {
    if (filename.endsWith('.tsx') || filename.endsWith('.ts')) return 'typescript';
    if (filename.endsWith('.jsx') || filename.endsWith('.js')) return 'javascript';
    if (filename.endsWith('.css')) return 'css';
    if (filename.endsWith('.json')) return 'json';
    if (filename.endsWith('.html')) return 'html';
    return 'typescript';
  };

  const getLineCount = () => {
    return code.split('\n').length;
  };

  // Editor mount handler to get editor reference
  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    
    // Configure TypeScript/JavaScript to allow JSX and not error on React imports
    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.Latest,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.ESNext,
      jsx: monaco.languages.typescript.JsxEmit.React,
      allowJs: true,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      skipLibCheck: true,
      strict: false,
      noEmit: true,
      isolatedModules: true,
    });
    
    monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.Latest,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.ESNext,
      jsx: monaco.languages.typescript.JsxEmit.React,
      allowJs: true,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      skipLibCheck: true,
      strict: false,
      noEmit: true,
      isolatedModules: true,
    });
    
    // Disable some diagnostics that aren't helpful for this editor
    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      noSuggestionDiagnostics: true,
      // Ignore "cannot find module" errors for common imports
      diagnosticCodesToIgnore: [2307, 2304, 7016, 2691, 1259, 1192],
    });
    
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      noSuggestionDiagnostics: true,
      diagnosticCodesToIgnore: [2307, 2304, 7016, 2691, 1259, 1192],
    });
    
    // Add React type definitions
    const reactTypes = `
declare module 'react' {
  export function useState<T>(initialState: T | (() => T)): [T, (newState: T | ((prevState: T) => T)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: any[]): void;
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: any[]): T;
  export function useMemo<T>(factory: () => T, deps: any[]): T;
  export function useRef<T>(initialValue: T): { current: T };
  export function useContext<T>(context: React.Context<T>): T;
  export function createContext<T>(defaultValue: T): React.Context<T>;
  export function memo<T>(component: T): T;
  export function forwardRef<T, P>(render: (props: P, ref: React.Ref<T>) => React.ReactElement | null): React.ForwardRefExoticComponent<P & React.RefAttributes<T>>;
  export const Fragment: React.ComponentType;
  export const Suspense: React.ComponentType<{ fallback: React.ReactNode }>;
  export function lazy<T extends React.ComponentType<any>>(factory: () => Promise<{ default: T }>): T;
  
  export interface FC<P = {}> { (props: P): React.ReactElement | null; }
  export type ReactNode = React.ReactElement | string | number | boolean | null | undefined | React.ReactNode[];
  export type ReactElement = any;
  export type ComponentType<P = {}> = React.FC<P> | React.Component<P>;
  export type Context<T> = { Provider: any; Consumer: any };
  export type Ref<T> = { current: T | null } | ((instance: T | null) => void) | null;
  export interface RefAttributes<T> { ref?: Ref<T>; }
  export interface ForwardRefExoticComponent<P> extends React.FC<P> {}
  export class Component<P = {}, S = {}> { props: P; state: S; setState(state: Partial<S>): void; render(): ReactNode; }
  
  const React: { useState: typeof useState; useEffect: typeof useEffect; useCallback: typeof useCallback; useMemo: typeof useMemo; useRef: typeof useRef; useContext: typeof useContext; createContext: typeof createContext; memo: typeof memo; forwardRef: typeof forwardRef; Fragment: typeof Fragment; Suspense: typeof Suspense; lazy: typeof lazy; createElement: any; Component: typeof Component; };
  export default React;
}
declare global { namespace JSX { interface Element {} interface IntrinsicElements { [elemName: string]: any; } } }
`;
    
    monaco.languages.typescript.typescriptDefaults.addExtraLib(reactTypes, 'file:///node_modules/@types/react/index.d.ts');
    monaco.languages.typescript.javascriptDefaults.addExtraLib(reactTypes, 'file:///node_modules/@types/react/index.d.ts');
    
    // Listen for cursor position changes
    editor.onDidChangeCursorPosition((e) => {
      setCursorPosition({
        line: e.position.lineNumber,
        column: e.position.column,
      });
    });
  };

  // Go to specific line in editor
  const handleGoToLine = (line: number) => {
    if (editorRef.current) {
      editorRef.current.setPosition({ lineNumber: line, column: 1 });
      editorRef.current.revealLineInCenter(line);
      editorRef.current.focus();
    }
  };

  // Close current tab handler
  const handleCloseCurrentTab = () => {
    if (activeTabId) {
      handleTabClose(activeTabId);
    }
  };

  // Switch to next tab
  const handleNextTab = () => {
    if (openTabs.length <= 1) return;
    const currentIndex = openTabs.findIndex(t => t.id === activeTabId);
    const nextIndex = (currentIndex + 1) % openTabs.length;
    handleTabClick(openTabs[nextIndex]);
  };

  // Switch to previous tab
  const handlePrevTab = () => {
    if (openTabs.length <= 1) return;
    const currentIndex = openTabs.findIndex(t => t.id === activeTabId);
    const prevIndex = currentIndex === 0 ? openTabs.length - 1 : currentIndex - 1;
    handleTabClick(openTabs[prevIndex]);
  };

  // Keyboard shortcuts
  useEditorShortcuts({
    onSave: handleSave,
    onCloseTab: handleCloseCurrentTab,
    onNextTab: handleNextTab,
    onPrevTab: handlePrevTab,
    onQuickOpen: () => setQuickOpenOpen(true),
    onGoToLine: () => setGoToLineOpen(true),
    onTogglePreview: () => setShowPreview(prev => !prev),
    onToggleSidebar: () => setShowFileTree(prev => !prev),
    onToggleTerminal: () => {}, // Not implemented in legacy ProjectPage
    enabled: !quickOpenOpen && !goToLineOpen,
  });

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="h-12 border-b border-border flex items-center justify-between px-4 bg-card/50 shrink-0">
        <div className="flex items-center gap-3">
          <Link to="/dashboard">
            <Button variant="ghost" size="sm" className="h-8">
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          </Link>
          <div className="h-5 w-px bg-border" />
          <h1 className="font-medium text-sm">{project?.name || "Project Editor"}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-8"
            onClick={() => setShowFileTree(!showFileTree)}
          >
            {showFileTree ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
          </Button>
          <Button
            variant={showPreview ? "secondary" : "ghost"}
            size="sm"
            className="h-8"
            onClick={() => setShowPreview(!showPreview)}
          >
            <Eye className="w-4 h-4 mr-1" />
            Preview
          </Button>
          <div className="flex items-center gap-1">
            {isAutoSaving && (
              <span className="text-xs text-muted-foreground flex items-center">
                <Loader2 className="w-3 h-3 animate-spin mr-1" />
                Auto-saving...
              </span>
            )}
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8"
              onClick={handleSave} 
              disabled={isSaving || isAutoSaving}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
              Save
            </Button>
          </div>
          <Button variant="default" size="sm" className="h-8" onClick={handleRunPreview}>
            <Play className="w-4 h-4 mr-1" />
            Run
          </Button>
          
          {project && id && (
            <ProjectActions
              projectId={id}
              projectName={project.name}
              files={files}
              pages={pages}
            />
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        {showFileTree && (
          <div className="w-60 border-r border-border flex flex-col shrink-0 bg-card/30">
            {/* Tabs */}
            <div className="flex border-b border-border">
              <button
                onClick={() => setActiveTab("files")}
                className={cn(
                  "flex-1 px-3 py-2 text-xs font-medium transition-colors",
                  activeTab === "files"
                    ? "text-white border-b-2 border-white bg-zinc-800/50"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Code className="w-3 h-3 inline mr-1" />
                Files
              </button>
              <button
                onClick={() => setActiveTab("pages")}
                className={cn(
                  "flex-1 px-3 py-2 text-xs font-medium transition-colors",
                  activeTab === "pages"
                    ? "text-white border-b-2 border-white bg-zinc-800/50"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <File className="w-3 h-3 inline mr-1" />
                Pages
              </button>
              <button
                onClick={() => setActiveTab("components")}
                className={cn(
                  "flex-1 px-3 py-2 text-xs font-medium transition-colors",
                  activeTab === "components"
                    ? "text-white border-b-2 border-white bg-zinc-800/50"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Layers className="w-3 h-3 inline mr-1" />
                Lib
              </button>
            </div>

            {/* Panel Content */}
            <div className="flex-1 overflow-hidden">
              {activeTab === "files" && (
                <FileTree
                  files={files}
                  activeFileId={activeTabId}
                  onFileSelect={handleFileSelect}
                  onFilesChange={setFiles}
                />
              )}

              {activeTab === "pages" && (
                <div className="p-2 space-y-1">
                  {pages.map((page) => (
                    <button
                      key={page.id}
                      onClick={() => handlePageClick(page)}
                      className={cn(
                        "w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md transition-colors text-left",
                        activeTabId === page.id
                          ? "bg-zinc-800 text-white"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <File className="w-4 h-4" />
                      <span>{page.name}</span>
                    </button>
                  ))}
                  <Dialog open={isNewPageDialogOpen} onOpenChange={setIsNewPageDialogOpen}>
                    <DialogTrigger asChild>
                      <button className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors">
                        <Plus className="w-4 h-4" />
                        <span>New Page</span>
                      </button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Create New Page</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 mt-4">
                        <Input
                          placeholder="Page name"
                          value={newPageName}
                          onChange={(e) => setNewPageName(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleCreatePage()}
                        />
                        <Button onClick={handleCreatePage} className="w-full" disabled={isCreatingPage}>
                          {isCreatingPage ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Creating...
                            </>
                          ) : (
                            "Create Page"
                          )}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}

              {activeTab === "components" && (
                <div className="p-2 space-y-1">
                  <p className="text-xs text-muted-foreground px-2 py-2">
                    Click to insert into editor
                  </p>
                  {savedComponents.length === 0 ? (
                    <p className="text-xs text-muted-foreground px-2">
                      No components saved yet
                    </p>
                  ) : (
                    savedComponents.map((comp) => (
                      <button
                        key={comp.id}
                        onClick={() => insertComponent(comp)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors text-left"
                      >
                        <Layers className="w-4 h-4 text-accent" />
                        <span className="truncate">{comp.name}</span>
                        <ChevronRight className="w-3 h-3 ml-auto" />
                      </button>
                    ))
                  )}
                  <Link to="/components">
                    <button className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md text-zinc-400 hover:bg-zinc-800 transition-colors">
                      <Settings className="w-4 h-4" />
                      <span>Manage Library</span>
                    </button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Editor */}
        <div className={cn("flex-1 flex flex-col min-w-0", showPreview && "w-1/2")}>
          {/* Editor Tabs */}
          <EditorTabs
            tabs={openTabs}
            activeTabId={activeTabId}
            onTabClick={handleTabClick}
            onTabClose={handleTabClose}
          />

          {/* Breadcrumbs */}
          <Breadcrumbs
            files={files}
            activeFileId={activeTabId}
          />

          {/* Monaco Editor */}
          <div className="flex-1">
            {activeTabId ? (
              <Editor
                height="100%"
                language={getFileLanguage(getActiveFileName())}
                theme="vs-dark"
                value={code}
                onChange={handleCodeChange}
                onMount={handleEditorMount}
                options={{
                  fontSize: 13,
                  fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
                  minimap: { enabled: true, scale: 0.75 },
                  padding: { top: 12 },
                  scrollBeyondLastLine: false,
                  lineNumbers: "on",
                  glyphMargin: false,
                  folding: true,
                  lineDecorationsWidth: 0,
                  lineNumbersMinChars: 4,
                  renderLineHighlight: "line",
                  cursorBlinking: "smooth",
                  smoothScrolling: true,
                  wordWrap: "on",
                  bracketPairColorization: { enabled: true },
                  automaticLayout: true,
                }}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <File className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">Select a file to start editing</p>
                  <p className="text-xs mt-2 text-muted-foreground/70">
                    Press <kbd className="px-1.5 py-0.5 bg-secondary rounded text-[10px]">Ctrl+P</kbd> to quick open
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Status Bar */}
          <StatusBar
            filename={getActiveFileName()}
            line={cursorPosition.line}
            column={cursorPosition.column}
          />
        </div>

        {/* Preview Panel */}
        {showPreview && (
          <div className="w-1/2 border-l border-border flex flex-col">
            <LivePreview
              code={code}
              fileName={getActiveFileName()}
              className="flex-1"
              autoRefresh={true}
              autoRefreshDelay={800}
              onClose={() => setShowPreview(false)}
            />
          </div>
        )}
      </div>

      {/* Quick File Open Dialog */}
      <QuickFileOpen
        open={quickOpenOpen}
        onOpenChange={setQuickOpenOpen}
        files={files}
        recentFiles={recentFiles}
        onFileSelect={handleFileSelect}
      />

      {/* Go to Line Dialog */}
      <GoToLineDialog
        open={goToLineOpen}
        onOpenChange={setGoToLineOpen}
        onGoToLine={handleGoToLine}
        maxLines={getLineCount()}
      />
    </div>
  );
};

export default ProjectPage;
