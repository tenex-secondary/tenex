import { useState, useEffect, useRef, KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { 
  FolderOpen, 
  Clock, 
  Loader2, 
  Plus, 
  Sparkles, 
  Wand2, 
  Send, 
  Code, 
  Layout, 
  Database, 
  ShoppingCart, 
  MessageSquare, 
  FileCode,
  ArrowRight
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { CommandPalette } from "@/components/CommandPalette";
import { cn } from "@/lib/utils";

interface Project {
  id: string;
  name: string;
  description: string | null;
  updated_at: string;
}

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const Dashboard = () => {
  const { user, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [displayName, setDisplayName] = useState<string | null>(null);
  
  // AI Chat state
  const [aiPrompt, setAiPrompt] = useState("");
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
      fetchUserProfile();
    }
  }, [user]);

  const fetchUserProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user?.id)
        .single();
      
      if (!error && data?.display_name) {
        const firstName = data.display_name.split(" ")[0];
        setDisplayName(firstName);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, description, updated_at")
        .order("updated_at", { ascending: false })
        .limit(6);

      if (error) throw error;
      setRecentProjects(data || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to load projects");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
    toast.success("Signed out successfully");
  };

  const handleAiSubmit = async () => {
    if (!aiPrompt.trim() || isCreatingProject) return;
    
    setIsCreatingProject(true);
    try {
      const { data: newProject, error } = await supabase
        .from("projects")
        .insert({
          name: `AI Project - ${new Date().toLocaleDateString()}`,
          description: aiPrompt,
          user_id: user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success("Creating your project with AI...");
      navigate(`/project/${newProject.id}?prompt=${encodeURIComponent(aiPrompt)}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsCreatingProject(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAiSubmit();
    }
  };

  // Quick starter suggestions
  const starterSuggestions = [
    { icon: Layout, label: "Landing Page", prompt: "Create a modern landing page with hero section, features, and pricing" },
    { icon: ShoppingCart, label: "E-commerce", prompt: "Build an e-commerce product page with cart functionality" },
    { icon: Database, label: "Dashboard", prompt: "Create an admin dashboard with charts and analytics" },
    { icon: MessageSquare, label: "Chat App", prompt: "Build a real-time chat interface with message history" },
    { icon: Code, label: "Portfolio", prompt: "Create a developer portfolio with projects showcase" },
    { icon: FileCode, label: "Blog", prompt: "Build a blog with article cards and search" },
  ];

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar onSignOut={handleSignOut} />
        
        <main className="flex-1 flex flex-col min-w-0">
          {/* Minimal Header */}
          <header className="h-14 border-b border-border/50 flex items-center px-4 md:px-6 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
            <SidebarTrigger className="mr-3" />
            <span className="font-semibold text-lg">Tenex</span>
          </header>

          <CommandPalette onSignOut={handleSignOut} />

          {/* Main Content */}
          <div className="flex-1 overflow-auto">
            <div className="max-w-3xl mx-auto px-4 py-8 md:py-16">
              
              {/* Hero Section */}
              <div className="text-center mb-8 md:mb-10">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">
                  {getTimeGreeting()}{displayName ? `, ${displayName}` : ""} 👋
                </h1>
                <p className="text-muted-foreground text-sm sm:text-base">
                  Describe what you want to build and let AI do the work
                </p>
              </div>

              {/* AI Input Box */}
              <div className="relative group mb-6">
                {/* Glow effect */}
                <div className="absolute -inset-0.5 bg-black rounded-xl opacity-20 group-hover:opacity-30 blur transition-opacity duration-300" />
                
                <div className="relative bg-card border border-border/60 rounded-xl overflow-hidden">
                  {/* Input area */}
                  <div className="p-4">
                    <div className="flex gap-3">
                      <div className="hidden sm:flex flex-shrink-0 w-9 h-9 rounded-lg bg-black items-center justify-center">
                        <Wand2 className="w-4 h-4 text-white" />
                      </div>
                      <Textarea
                        ref={textareaRef}
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Describe what you want to build..."
                        className="min-h-[80px] sm:min-h-[100px] resize-none border-0 bg-transparent text-sm sm:text-base placeholder:text-muted-foreground/50 focus-visible:ring-0 p-0"
                        disabled={isCreatingProject}
                      />
                    </div>
                  </div>
                  
                  {/* Footer */}
                  <div className="flex items-center justify-between px-4 py-3 border-t border-border/40 bg-muted/20">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Sparkles className="w-3 h-3" />
                      <span className="hidden sm:inline">AI-powered</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <kbd className="hidden sm:inline-flex text-[10px] px-2 py-1 rounded bg-muted text-muted-foreground">
                        Enter ↵
                      </kbd>
                      <Button
                        onClick={handleAiSubmit}
                        disabled={!aiPrompt.trim() || isCreatingProject}
                        size="sm"
                        className="bg-black hover:bg-zinc-800 text-white px-4"
                      >
                        {isCreatingProject ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5 mr-1.5" />
                            Build
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Suggestions */}
              <div className="mb-10 md:mb-12">
                <p className="text-xs text-muted-foreground text-center mb-3">
                  Quick start ideas
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {starterSuggestions.map((item, i) => (
                    <button
                      key={i}
                      onClick={() => setAiPrompt(item.prompt)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 p-2.5 sm:p-3 rounded-lg",
                        "border border-border/50 bg-card/50 hover:bg-card hover:border-zinc-600",
                        "transition-all duration-200 group"
                      )}
                    >
                      <item.icon className="w-4 h-4 text-muted-foreground group-hover:text-white transition-colors" />
                      <span className="text-[10px] sm:text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div className="relative mb-8">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/50" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-background px-3 text-xs text-muted-foreground">
                    or continue where you left off
                  </span>
                </div>
              </div>

              {/* Recent Projects */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-medium text-muted-foreground">Recent Projects</h2>
                  <Link to="/projects">
                    <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
                      View all <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                  </Link>
                </div>

                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  </div>
                ) : recentProjects.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {recentProjects.map((project) => (
                      <Link
                        key={project.id}
                        to={`/project/${project.id}`}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-lg",
                          "border border-border/50 bg-card/30 hover:bg-card hover:border-zinc-600",
                          "transition-all duration-200 group"
                        )}
                      >
                        <div className="w-8 h-8 rounded-md bg-zinc-800 flex items-center justify-center flex-shrink-0">
                          <FolderOpen className="w-4 h-4 text-zinc-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate group-hover:text-white transition-colors">
                            {project.name}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatTimeAgo(project.updated_at)}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Link
                    to="/projects"
                    className={cn(
                      "flex flex-col items-center justify-center py-10 rounded-lg",
                      "border-2 border-dashed border-border/50 hover:border-zinc-600",
                      "transition-colors group"
                    )}
                  >
                    <Plus className="w-6 h-6 text-muted-foreground mb-2 group-hover:text-white transition-colors" />
                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                      Create your first project
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default Dashboard;
