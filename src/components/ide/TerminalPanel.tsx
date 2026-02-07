import { useState, useRef, useEffect } from "react";
import { X, Terminal, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TerminalPanelProps {
  projectName?: string;
  onClose?: () => void;
  className?: string;
}

interface TerminalLine {
  type: "input" | "output" | "error" | "info";
  content: string;
}

interface PackageJson {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

export const TerminalPanel = ({ projectName = "project", onClose, className }: TerminalPanelProps) => {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<TerminalLine[]>([
    { type: "info", content: "Welcome to Tenex Terminal" },
    { type: "info", content: "Type 'help' for available commands" },
    { type: "output", content: "" },
  ]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [packages, setPackages] = useState<PackageJson>({
    dependencies: { "react": "^18.2.0", "react-dom": "^18.2.0" },
    devDependencies: { "vite": "^5.0.0", "typescript": "^5.0.0" }
  });
  
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [history]);

  const addLine = (type: TerminalLine["type"], content: string) => {
    setHistory(prev => [...prev, { type, content }]);
  };

  const simulateNpmInstall = (packageName: string, isDev: boolean = false) => {
    addLine("output", `npm ${isDev ? "install -D" : "install"} ${packageName}`);
    addLine("info", "Resolving dependencies...");
    
    setTimeout(() => {
      const version = "^" + Math.floor(Math.random() * 10) + "." + Math.floor(Math.random() * 10) + "." + Math.floor(Math.random() * 10);
      
      if (isDev) {
        setPackages(prev => ({
          ...prev,
          devDependencies: { ...prev.devDependencies, [packageName]: version }
        }));
      } else {
        setPackages(prev => ({
          ...prev,
          dependencies: { ...prev.dependencies, [packageName]: version }
        }));
      }
      
      addLine("output", `+ ${packageName}@${version.replace("^", "")}`);
      addLine("info", "added 1 package in 1.2s");
      addLine("output", "");
    }, 800);
  };

  const processCommand = (cmd: string) => {
    const trimmed = cmd.trim();
    if (!trimmed) return;

    addLine("input", `$ ${trimmed}`);
    setCommandHistory(prev => [...prev, trimmed]);

    const parts = trimmed.split(" ");
    const command = parts[0];
    const args = parts.slice(1);

    switch (command) {
      case "help":
        addLine("info", "Available commands:");
        addLine("output", "  npm install <package>  - Install a package");
        addLine("output", "  npm install -D <pkg>   - Install dev dependency");
        addLine("output", "  npm list               - List installed packages");
        addLine("output", "  npm run dev            - Start dev server (simulated)");
        addLine("output", "  npm run build          - Build project (simulated)");
        addLine("output", "  ls                     - List files");
        addLine("output", "  pwd                    - Print working directory");
        addLine("output", "  clear                  - Clear terminal");
        addLine("output", "  help                   - Show this help");
        break;

      case "clear":
        setHistory([]);
        break;

      case "pwd":
        addLine("output", `/home/tenex/${projectName}`);
        break;

      case "ls":
        addLine("output", "src/  node_modules/  package.json  tsconfig.json  vite.config.ts");
        break;

      case "npm":
        if (args[0] === "install" || args[0] === "i") {
          const isDev = args.includes("-D") || args.includes("--save-dev");
          const pkgName = args.filter(a => !a.startsWith("-"))[1];
          if (pkgName) {
            simulateNpmInstall(pkgName, isDev);
          } else {
            addLine("info", "Installing dependencies from package.json...");
            setTimeout(() => {
              addLine("output", `added ${Object.keys(packages.dependencies).length + Object.keys(packages.devDependencies).length} packages in 2.1s`);
              addLine("output", "");
            }, 1000);
          }
        } else if (args[0] === "list" || args[0] === "ls") {
          addLine("output", `${projectName}@1.0.0`);
          addLine("output", "├── dependencies:");
          Object.entries(packages.dependencies).forEach(([name, version]) => {
            addLine("output", `│   └── ${name}@${version.replace("^", "")}`);
          });
          addLine("output", "└── devDependencies:");
          Object.entries(packages.devDependencies).forEach(([name, version]) => {
            addLine("output", `    └── ${name}@${version.replace("^", "")}`);
          });
        } else if (args[0] === "run") {
          if (args[1] === "dev") {
            addLine("info", "Starting development server...");
            setTimeout(() => {
              addLine("output", "  VITE v5.0.0  ready in 300 ms");
              addLine("output", "");
              addLine("output", "  ➜  Local:   http://localhost:5173/");
              addLine("output", "  ➜  Network: http://192.168.1.100:5173/");
              addLine("info", "(This is a simulation - use Preview to see your app)");
              addLine("output", "");
            }, 500);
          } else if (args[1] === "build") {
            addLine("info", "Building for production...");
            setTimeout(() => {
              addLine("output", "vite v5.0.0 building for production...");
              addLine("output", "✓ 100 modules transformed.");
              addLine("output", "dist/index.html    0.50 kB");
              addLine("output", "dist/assets/*.js   150.00 kB");
              addLine("output", "dist/assets/*.css  20.00 kB");
              addLine("info", "Build complete!");
              addLine("output", "");
            }, 1000);
          } else {
            addLine("error", `Missing script: ${args[1] || "(none)"}`);
          }
        } else {
          addLine("error", `Unknown npm command: ${args[0] || "(none)"}`);
        }
        break;

      case "node":
        addLine("output", "v20.10.0");
        break;

      case "git":
        if (args[0] === "status") {
          addLine("output", "On branch main");
          addLine("output", "nothing to commit, working tree clean");
        } else if (args[0] === "init") {
          addLine("output", "Initialized empty Git repository");
        } else {
          addLine("output", `git ${args.join(" ")} (simulated)`);
        }
        break;

      case "echo":
        addLine("output", args.join(" "));
        break;

      case "cat":
        if (args[0] === "package.json") {
          addLine("output", JSON.stringify({ name: projectName, version: "1.0.0", ...packages }, null, 2));
        } else {
          addLine("error", `cat: ${args[0]}: No such file`);
        }
        break;

      default:
        addLine("error", `Command not found: ${command}`);
        addLine("info", "Type 'help' for available commands");
    }
    
    addLine("output", "");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      processCommand(input);
      setInput("");
      setHistoryIndex(-1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (historyIndex < commandHistory.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setInput(commandHistory[commandHistory.length - 1 - newIndex]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(commandHistory[commandHistory.length - 1 - newIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput("");
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setHistory([]);
    }
  };

  return (
    <div className={cn("flex flex-col bg-[#0a0c10] border-t border-border", className)}>
      {/* Terminal Header */}
      <div className="h-9 flex items-center justify-between px-3 bg-card/50 border-b border-border">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-primary" />
          <span className="text-xs font-medium">Terminal</span>
          <span className="text-xs text-muted-foreground">- bash</span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" title="New Terminal">
            <Plus className="w-3.5 h-3.5" />
          </Button>
          {onClose && (
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={onClose}>
              <X className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Terminal Content */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-auto p-3 font-mono text-[13px] leading-relaxed"
        onClick={() => inputRef.current?.focus()}
      >
        {history.map((line, i) => (
          <div 
            key={i} 
            className={cn(
              line.type === "input" && "text-green-400",
              line.type === "output" && "text-gray-300",
              line.type === "error" && "text-red-400",
              line.type === "info" && "text-cyan-400"
            )}
          >
            {line.content || "\u00A0"}
          </div>
        ))}
        
        {/* Input line */}
        <div className="flex items-center text-green-400">
          <span className="text-cyan-400">~/</span>
          <span className="text-primary mx-1">{projectName}</span>
          <span className="mr-2">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent outline-none border-none text-gray-300"
            spellCheck={false}
            autoFocus
          />
        </div>
      </div>
    </div>
  );
};

export default TerminalPanel;
