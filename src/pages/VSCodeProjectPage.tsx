import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import Editor, { OnMount, loader } from "@monaco-editor/react";
import { Button } from "@/components/ui/button";
import { 
  ChevronLeft, 
  Play, 
  Plus, 
  File, 
  Layers,
  Eye,
  Loader2,
  Save,
  X,
  Search,
  Settings,
  Terminal,
  SplitSquareHorizontal,
  Code,
  ChevronUp,
  ChevronDown,
  Maximize2,
  Minimize2,
  Sparkles,
  Globe
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { FileNode } from "@/components/ide/VSCodeFileTreeItem";
import { VSCodeExplorer } from "@/components/ide/VSCodeExplorer";
import { VSCodeEditorTabs, OpenTab } from "@/components/ide/VSCodeEditorTabs";
import { VSCodeStatusBar } from "@/components/ide/VSCodeStatusBar";
import { ActivityBar, ActivityView } from "@/components/ide/ActivityBar";
import { QuickFileOpen } from "@/components/ide/QuickFileOpen";
import { GoToLineDialog } from "@/components/ide/GoToLineDialog";
import { LivePreview } from "@/components/ide/LivePreview";
import { TerminalPanel } from "@/components/ide/TerminalPanel";
import { AIAssistantPanel } from "@/components/ide/AIAssistantPanel";
import { VibeCodingPanel } from "@/components/ide/VibeCodingPanel";
import { CloudDeploymentPanel } from "@/components/ide/CloudDeploymentPanel";
import { ResizablePanel } from "@/components/ide/ResizablePanel";
import { useEditorShortcuts } from "@/hooks/useEditorShortcuts";
import { ProjectActions } from "@/components/project/ProjectActions";
import { vscodeDarkPlusTheme, vscodeEditorOptions } from "@/lib/vscodeTheme";
import { ScrollArea } from "@/components/ui/scroll-area";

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
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-black flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">
          Hello, Tenex! 🚀
        </h1>
        <p className="text-xl text-blue-200">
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
          { id: "5", name: "Button.tsx", type: "file", content: `import React from 'react';\n\ninterface ButtonProps {\n  children: React.ReactNode;\n  onClick?: () => void;\n}\n\nexport const Button = ({ children, onClick }: ButtonProps) => {\n  return (\n    <button\n      onClick={onClick}\n      className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"\n    >\n      {children}\n    </button>\n  );\n};` },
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

const VSCodeProjectPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();
  
  // Get initial prompt from URL if present
  const initialPrompt = searchParams.get('prompt') || '';
  
  const [project, setProject] = useState<{ id: string; name: string } | null>(null);
  const [pages, setPages] = useState<PageType[]>([]);
  const [savedComponents, setSavedComponents] = useState<SavedComponent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [files, setFiles] = useState<FileNode[]>(initialFiles);
  const [openTabs, setOpenTabs] = useState<OpenTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | undefined>();
  
  const [code, setCode] = useState(defaultCode);
  const [showPreview, setShowPreview] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [activeView, setActiveView] = useState<ActivityView>("explorer");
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
  const [showTerminal, setShowTerminal] = useState(false);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [showVibeCoding, setShowVibeCoding] = useState(true); // Always show vibe coding by default
  const [showCloudDeployment, setShowCloudDeployment] = useState(false);
  const [showCodeEditor, setShowCodeEditor] = useState(false); // Code editor hidden by default
  const [showChatPanel, setShowChatPanel] = useState(true); // Toggle chat panel visibility
  const [chatPanelWidth, setChatPanelWidth] = useState(320); // Resizable chat panel width
  const [isResizing, setIsResizing] = useState(false);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string>(initialPrompt);
  const [monacoLoaded, setMonacoLoaded] = useState(false);
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const resizeRef = useRef<HTMLDivElement>(null);
  const [activePage, setActivePage] = useState<PageType | null>(null);

  // Function to build file tree from pages
  const buildFileTreeFromPages = (pages: PageType[]): FileNode[] => {
    const root: FileNode[] = [];
    const folderMap = new Map<string, FileNode>();

    // Start with initial files as base
    const baseFiles = JSON.parse(JSON.stringify(initialFiles));

    // Add uploaded files from pages
    pages.forEach(page => {
      const pathParts = page.name.split('/');
      let currentPath = '';
      let currentNodes = baseFiles;

      pathParts.forEach((part, index) => {
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        const isLast = index === pathParts.length - 1;

        // Check if this node already exists
        let existingNode = currentNodes.find(node => node.name === part);

        if (!existingNode) {
          if (isLast) {
            // Create file node
            existingNode = {
              id: page.id,
              name: part,
              type: 'file',
              content: page.content
            };
          } else {
            // Create folder node
            existingNode = {
              id: `folder-${currentPath}`,
              name: part,
              type: 'folder',
              children: []
            };
          }
          currentNodes.push(existingNode);
        }

        if (!isLast && existingNode.type === 'folder') {
          currentNodes = existingNode.children || [];
        }
      });
    });

    return baseFiles;
  };

  // Register VS Code theme on mount
  useEffect(() => {
    loader.init().then((monaco) => {
      monacoRef.current = monaco;
      monaco.editor.defineTheme('vscode-dark-plus', vscodeDarkPlusTheme);
      monaco.editor.setTheme('vscode-dark-plus');
      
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
  
  export interface FC<P = {}> {
    (props: P): React.ReactElement | null;
  }
  export type ReactNode = React.ReactElement | string | number | boolean | null | undefined | React.ReactNode[];
  export type ReactElement = any;
  export type ComponentType<P = {}> = React.FC<P> | React.Component<P>;
  export type Context<T> = { Provider: any; Consumer: any };
  export type Ref<T> = { current: T | null } | ((instance: T | null) => void) | null;
  export interface RefAttributes<T> { ref?: Ref<T>; }
  export interface ForwardRefExoticComponent<P> extends React.FC<P> {}
  export class Component<P = {}, S = {}> { props: P; state: S; setState(state: Partial<S>): void; render(): ReactNode; }
  
  const React: {
    useState: typeof useState;
    useEffect: typeof useEffect;
    useCallback: typeof useCallback;
    useMemo: typeof useMemo;
    useRef: typeof useRef;
    useContext: typeof useContext;
    createContext: typeof createContext;
    memo: typeof memo;
    forwardRef: typeof forwardRef;
    Fragment: typeof Fragment;
    Suspense: typeof Suspense;
    lazy: typeof lazy;
    createElement: any;
    Component: typeof Component;
  };
  export default React;
}

declare global {
  namespace JSX {
    interface Element {}
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}
`;
      
      monaco.languages.typescript.typescriptDefaults.addExtraLib(reactTypes, 'file:///node_modules/@types/react/index.d.ts');
      monaco.languages.typescript.javascriptDefaults.addExtraLib(reactTypes, 'file:///node_modules/@types/react/index.d.ts');
      
      setMonacoLoaded(true);
    });
  }, []);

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

      // Build file tree from pages
      const fileTree = buildFileTreeFromPages(formattedPages);
      setFiles(fileTree);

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

  const handleFilesChange = async (newFiles: FileNode[]) => {
    setFiles(newFiles);
    
    // Find newly created files that need to be saved to database
    const findNewFiles = (nodes: FileNode[]): FileNode[] => {
      const newOnes: FileNode[] = [];
      nodes.forEach(node => {
        if (node.type === 'file' && !pages.find(p => p.id === node.id)) {
          newOnes.push(node);
        }
        if (node.children) {
          newOnes.push(...findNewFiles(node.children));
        }
      });
      return newOnes;
    };

    const newFileNodes = findNewFiles(newFiles);
    
    // Save new files to database
    for (const fileNode of newFileNodes) {
      if (user && id) {
        try {
          // Build the full path for the file
          const buildPath = (nodes: FileNode[], targetId: string, currentPath = ''): string => {
            for (const node of nodes) {
              const nodePath = currentPath ? `${currentPath}/${node.name}` : node.name;
              if (node.id === targetId) {
                return nodePath;
              }
              if (node.children) {
                const found = buildPath(node.children, targetId, nodePath);
                if (found) return found;
              }
            }
            return '';
          };

          const filePath = buildPath(newFiles, fileNode.id);
          
          await supabase.from("pages").insert({
            project_id: id,
            user_id: user.id,
            name: filePath,
            content: fileNode.content || "",
          });
          
          // Add to pages state
          setPages(prev => [...prev, {
            id: fileNode.id,
            name: filePath,
            content: fileNode.content || ""
          }]);
        } catch (error) {
          console.error("Error saving new file:", error);
        }
      }
    }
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
    // Replace all tabs with just the current page (don't accumulate open files)
    setOpenTabs([{ id: page.id, name: page.name, type: "page" }]);
    setActiveTabId(page.id);
    setActivePage(page);
    setCode(page.content);
  };

  const handleFileSelect = (node: FileNode) => {
    if (node.type === "folder") return;

    // Replace all tabs with just the current file (don't accumulate open files)
    setOpenTabs([{ id: node.id, name: node.name, type: "file" }]);
    setActiveTabId(node.id);
    setCode(node.content || "");
    setActivePage(null);
    
    // Auto-show preview when opening a file
    setShowPreview(true);
    setPreviewKey(prev => prev + 1);
    
    // Track recent files
    setRecentFiles(prev => {
      const filtered = prev.filter(id => id !== node.id);
      return [node.id, ...filtered].slice(0, 10);
    });
  };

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
      
      if (autoSaveEnabled) {
        if (autoSaveTimeoutRef.current) {
          clearTimeout(autoSaveTimeoutRef.current);
        }
        autoSaveTimeoutRef.current = setTimeout(() => {
          performAutoSave(activePage, newCode);
        }, 2000);
      }
    } else if (activeTabId) {
      setFiles(prev => updateFileContent(prev, activeTabId, newCode));
      setOpenTabs(prev => prev.map(t => 
        t.id === activeTabId ? { ...t, isDirty: true } : t
      ));
    }
  };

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
        toast.success("Saved!");
      } catch (error) {
        console.error("Error saving page:", error);
        toast.error("Failed to save");
      } finally {
        setIsSaving(false);
      }
    } else {
      setOpenTabs(prev => prev.map(t => 
        t.id === activeTabId ? { ...t, isDirty: false } : t
      ));
      toast.success("Saved!");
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
    setShowPreview(true);
    setPreviewKey(prev => prev + 1);
    toast.success("Preview updated!");
  };

  const getActiveFileName = () => {
    const activeTab = openTabs.find(t => t.id === activeTabId);
    return activeTab?.name || "Untitled";
  };

  const getFileLanguage = (filename: string) => {
    if (filename.endsWith('.tsx') || filename.endsWith('.ts')) return 'typescript';
    if (filename.endsWith('.jsx') || filename.endsWith('.js')) return 'javascript';
    if (filename.endsWith('.css') || filename.endsWith('.scss')) return 'css';
    if (filename.endsWith('.json')) return 'json';
    if (filename.endsWith('.html')) return 'html';
    if (filename.endsWith('.md')) return 'markdown';
    if (filename.endsWith('.py')) return 'python';
    return 'typescript';
  };

  const getLineCount = () => {
    return code.split('\n').length;
  };

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    
    editor.onDidChangeCursorPosition((e) => {
      setCursorPosition({
        line: e.position.lineNumber,
        column: e.position.column,
      });
    });
  };

  const handleGoToLine = (line: number) => {
    if (editorRef.current) {
      editorRef.current.setPosition({ lineNumber: line, column: 1 });
      editorRef.current.revealLineInCenter(line);
      editorRef.current.focus();
    }
  };

  // Resize handler for chat panel
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    
    const startX = e.clientX;
    const startWidth = chatPanelWidth;
    
    const handleMouseMove = (e: MouseEvent) => {
      const delta = e.clientX - startX;
      const newWidth = Math.max(220, Math.min(500, startWidth + delta));
      setChatPanelWidth(newWidth);
    };
    
    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [chatPanelWidth]);

  const handleCloseCurrentTab = () => {
    if (activeTabId) {
      handleTabClose(activeTabId);
    }
  };

  const handleNextTab = () => {
    if (openTabs.length <= 1) return;
    const currentIndex = openTabs.findIndex(t => t.id === activeTabId);
    const nextIndex = (currentIndex + 1) % openTabs.length;
    handleTabClick(openTabs[nextIndex]);
  };

  const handlePrevTab = () => {
    if (openTabs.length <= 1) return;
    const currentIndex = openTabs.findIndex(t => t.id === activeTabId);
    const prevIndex = currentIndex === 0 ? openTabs.length - 1 : currentIndex - 1;
    handleTabClick(openTabs[prevIndex]);
  };

  useEditorShortcuts({
    onSave: handleSave,
    onCloseTab: handleCloseCurrentTab,
    onNextTab: handleNextTab,
    onPrevTab: handlePrevTab,
    onQuickOpen: () => setQuickOpenOpen(true),
    onGoToLine: () => setGoToLineOpen(true),
    onTogglePreview: () => setShowPreview(prev => !prev),
    onToggleSidebar: () => setShowSidebar(prev => !prev),
    onToggleTerminal: () => setShowTerminal(prev => !prev),
    onToggleAI: () => setShowAIPanel(prev => !prev),
    onToggleVibeCoding: () => setShowVibeCoding(prev => !prev),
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
    <div className="h-screen bg-[#0a0a0a] flex flex-col overflow-hidden">
      {/* Header - Lovable style */}
      <header className="h-12 bg-[#0d0d0d] border-b border-zinc-800 flex items-center justify-between px-2 sm:px-4 select-none shrink-0">
        {/* Left - Project name */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-800 cursor-pointer">
            <svg width="20" height="20" viewBox="0 0 100 100" className="rounded">
              <rect x="0" y="0" width="100" height="100" rx="16" fill="black" />
              <line x1="0" y1="100" x2="100" y2="0" stroke="white" strokeWidth="8" />
            </svg>
            <span className="text-sm font-medium text-zinc-100">{project?.name || "Project"}</span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
          </div>
        </div>

        {/* Center - Control icons */}
        <div className="flex items-center gap-1">
          {/* Undo/Redo */}
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-zinc-500 hover:text-zinc-300">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-zinc-500 hover:text-zinc-300">
            <ChevronLeft className="h-4 w-4 rotate-180" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-zinc-500 hover:text-zinc-300">
            <SplitSquareHorizontal className="h-4 w-4" />
          </Button>
          
          <div className="h-5 w-px bg-zinc-700 mx-1" />
          
          {/* Toggle buttons */}
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-8 w-8 p-0",
              showChatPanel ? "text-zinc-100 bg-zinc-800" : "text-zinc-500 hover:text-zinc-300"
            )}
            onClick={() => setShowChatPanel(!showChatPanel)}
          >
            <Sparkles className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-8 w-8 p-0",
              showCodeEditor ? "text-zinc-100 bg-zinc-800" : "text-zinc-500 hover:text-zinc-300"
            )}
            onClick={() => setShowCodeEditor(!showCodeEditor)}
          >
            <Code className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-zinc-500 hover:text-zinc-300">
            <Layers className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-zinc-500 hover:text-zinc-300">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        
        {/* Right - Actions */}
        <div className="flex items-center gap-2">
          {isAutoSaving && (
            <span className="text-xs text-zinc-500 flex items-center">
              <Loader2 className="w-3 h-3 animate-spin mr-1" />
              Saving...
            </span>
          )}
          
          {/* Preview button */}
          <Button 
            variant="outline" 
            size="sm" 
            className={cn(
              "h-8 px-3 border-zinc-700 gap-1.5",
              showPreview 
                ? "bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700" 
                : "bg-zinc-900 text-zinc-100 hover:bg-zinc-800"
            )}
            onClick={handleRunPreview}
          >
            <Play className="w-3.5 h-3.5" />
            Preview
          </Button>
          
          {/* Share button */}
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 px-3 bg-zinc-900 border-zinc-700 text-zinc-100 hover:bg-zinc-800 gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            Share
          </Button>
          
          {/* Upgrade button */}
          <Button 
            variant="default" 
            size="sm" 
            className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Upgrade
          </Button>
          
          {/* Publish button */}
          <Button 
            variant="default" 
            size="sm" 
            className="h-8 px-4 bg-black hover:bg-zinc-800 text-white"
            onClick={handleSave}
            disabled={isSaving}
          >
            Publish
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

      {/* Main Content - Desktop Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Vibe Coding Chat (resizable, collapsible) */}
        {showChatPanel && (
          <div 
            className="flex flex-col shrink-0 relative"
            style={{ width: showCodeEditor ? chatPanelWidth : '30%', minWidth: 280, maxWidth: 500 }}
          >
            <VibeCodingPanel
              isOpen={true}
              onClose={() => {}}
                currentCode={code}
                currentFileName={getActiveFileName()}
                onInsertCode={(insertedCode) => {
                  setCode(prev => prev + '\n' + insertedCode);
                  toast.success("Code inserted!");
                }}
                onCreateFile={(fileName, fileCode) => {
                  const pathParts = fileName.replace(/\\/g, '/').split('/');
                  const actualFileName = pathParts.pop() || fileName;
                  
                  const createFileInTree = (nodes: FileNode[], pathIndex: number): FileNode[] => {
                    if (pathIndex >= pathParts.length) {
                    const existingIndex = nodes.findIndex(n => n.name === actualFileName && n.type === 'file');
                    if (existingIndex >= 0) {
                      const updated = [...nodes];
                      updated[existingIndex] = { ...updated[existingIndex], content: fileCode };
                      return updated;
                    }
                    return [...nodes, {
                      id: `vibe-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                      name: actualFileName,
                      type: "file" as const,
                      content: fileCode,
                    }];
                  }
                  
                  const folderName = pathParts[pathIndex];
                  const existingFolder = nodes.find(n => n.name === folderName && n.type === 'folder');
                  
                  if (existingFolder) {
                    return nodes.map(n => 
                      n.name === folderName && n.type === 'folder'
                        ? { ...n, children: createFileInTree(n.children || [], pathIndex + 1) }
                        : n
                    );
                  } else {
                    const newFolder: FileNode = {
                      id: `folder-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                      name: folderName,
                      type: "folder",
                      children: createFileInTree([], pathIndex + 1),
                    };
                    return [...nodes, newFolder];
                  }
                };
                
                const updatedFiles = createFileInTree([...files], 0);
                handleFilesChange(updatedFiles);
                
                const findFile = (nodes: FileNode[], name: string): FileNode | null => {
                  for (const node of nodes) {
                    if (node.name === name && node.type === 'file') return node;
                    if (node.children) {
                      const found = findFile(node.children, name);
                      if (found) return found;
                    }
                  }
                  return null;
                };
                
                const newFile = findFile(updatedFiles, actualFileName);
                if (newFile) {
                  handleFileSelect(newFile);
                  setShowCodeEditor(true);
                }
                
                toast.success(`Created ${fileName}!`, {
                  description: "File added to project",
                });
              }}
              onGenerationComplete={() => {
                // Auto-show preview and hide code editor when AI finishes generating
                setShowPreview(true);
                setPreviewKey(prev => prev + 1);
                setShowCodeEditor(false); // Hide code, show preview only
              }}
              initialPrompt={pendingAiPrompt}
              onInitialPromptConsumed={() => {
                setPendingAiPrompt("");
                const url = new URL(window.location.href);
                url.searchParams.delete('prompt');
                window.history.replaceState({}, '', url.toString());
              }}
              className="h-full"
            />
            
            {/* Resize Handle */}
            <div
              ref={resizeRef}
              onMouseDown={handleResizeStart}
              className={cn(
                "absolute right-0 top-0 bottom-0 w-1 cursor-col-resize z-10 group",
                "hover:bg-zinc-600 transition-colors",
                isResizing && "bg-zinc-600"
              )}
            >
              <div className={cn(
                "absolute inset-y-0 -left-1 -right-1",
                "group-hover:bg-zinc-600/20"
              )} />
            </div>
          </div>
          )}

          {/* Middle Panel - Code Editor (shown when toggled or when chat is hidden) */}
          {(showCodeEditor || !showChatPanel) && (
            <div className="flex-1 flex flex-col min-w-0 border-l border-zinc-800">
              <div className="h-12 bg-[#0d0d0d] flex items-center justify-between px-2 border-b border-zinc-800">
                <div className="flex items-center gap-1">
                  <Button
                    variant={showSidebar ? "secondary" : "ghost"}
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setShowSidebar(!showSidebar)}
                  >
                    <File className="w-3.5 h-3.5 mr-1" />
                    Explorer
                  </Button>
                </div>
                <VSCodeEditorTabs
                  tabs={openTabs}
                  activeTabId={activeTabId}
                  onTabClick={handleTabClick}
                  onTabClose={handleTabClose}
                />
              </div>

              <div className="flex-1 flex overflow-hidden">
                {showSidebar && (
                  <div className="w-48 lg:w-52 border-r border-zinc-800 shrink-0">
                    <VSCodeExplorer
                      files={files}
                      activeFileId={activeTabId}
                      projectName={project?.name}
                      onFileSelect={handleFileSelect}
                      onFilesChange={handleFilesChange}
                    />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  {activeTabId ? (
                    monacoLoaded ? (
                      <Editor
                        height="100%"
                        language={getFileLanguage(getActiveFileName())}
                        theme="vscode-dark-plus"
                        value={code}
                        onChange={handleCodeChange}
                        onMount={handleEditorMount}
                        options={vscodeEditorOptions}
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center bg-[#0a0a0a]">
                        <div className="text-center">
                          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-zinc-500" />
                          <p className="text-zinc-500">Loading editor...</p>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="h-full flex items-center justify-center bg-[#0a0a0a]">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-lg bg-zinc-900 flex items-center justify-center">
                          <File className="w-8 h-8 text-zinc-600" />
                        </div>
                        <p className="text-zinc-300 text-sm mb-2">No file open</p>
                        <p className="text-zinc-500 text-xs">
                          Select a file from the explorer
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Right Panel - Preview (always visible) */}
          <div className="flex-1 flex flex-col border-l border-zinc-800 p-2 min-w-[400px]">
            <div className="flex-1 rounded-xl overflow-hidden border border-zinc-700">
              <LivePreview
                key={previewKey}
                code={code}
                files={files}
                fileName={getActiveFileName()}
                className="flex-1 h-full"
                autoRefresh={true}
                autoRefreshDelay={800}
              />
            </div>
          </div>
      </div>

      {/* Status Bar */}
      <VSCodeStatusBar
        filename={getActiveFileName()}
        line={cursorPosition.line}
        column={cursorPosition.column}
        onGoToLine={() => setGoToLineOpen(true)}
      />

      {/* Dialogs */}
      <QuickFileOpen
        open={quickOpenOpen}
        onOpenChange={setQuickOpenOpen}
        files={files}
        recentFiles={recentFiles}
        onFileSelect={handleFileSelect}
      />

      <GoToLineDialog
        open={goToLineOpen}
        onOpenChange={setGoToLineOpen}
        onGoToLine={handleGoToLine}
        maxLines={getLineCount()}
      />
    </div>
  );
};

export default VSCodeProjectPage;
