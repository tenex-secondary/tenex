import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Plus, Search, Code, Copy, Trash2, MoreVertical, Loader2, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { starterSnippets, snippetCategories, StarterSnippet } from "@/data/starterSnippets";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUsageLimits } from "@/hooks/useUsageLimits";
import { UpgradeDialog } from "@/components/UpgradeDialog";
import { UsageMeter } from "@/components/UsageMeter";

interface Component {
  id: string;
  name: string;
  description: string | null;
  code: string;
  created_at: string;
}

const ComponentsLibrary = () => {
  const { user, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [components, setComponents] = useState<Component[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newComponentName, setNewComponentName] = useState("");
  const [newComponentDescription, setNewComponentDescription] = useState("");
  const [newComponentCode, setNewComponentCode] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  
  const { canCreateComponent, getUpgradeMessage, refreshUsage } = useUsageLimits();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchComponents();
    }
  }, [user]);

  const fetchComponents = async () => {
    try {
      const { data, error } = await supabase
        .from("components")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setComponents(data || []);
    } catch (error) {
      console.error("Error fetching components:", error);
      toast.error("Failed to load components");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateComponent = async () => {
    if (!newComponentName.trim()) {
      toast.error("Please enter a component name");
      return;
    }
    if (!newComponentCode.trim()) {
      toast.error("Please add component code");
      return;
    }

    if (!user) {
      toast.error("Please sign in to create a component");
      return;
    }

    // Check usage limits
    if (!canCreateComponent) {
      setIsDialogOpen(false);
      setShowUpgradeDialog(true);
      return;
    }

    setIsCreating(true);
    try {
      const { data, error } = await supabase
        .from("components")
        .insert({
          name: newComponentName,
          description: newComponentDescription || null,
          code: newComponentCode,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setComponents([data, ...components]);
      setNewComponentName("");
      setNewComponentDescription("");
      setNewComponentCode("");
      setIsDialogOpen(false);
      toast.success("Component created successfully!");
      
      // Refresh usage counts
      refreshUsage();
    } catch (error) {
      console.error("Error creating component:", error);
      toast.error("Failed to create component");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Code copied to clipboard!");
  };

  const handleDeleteComponent = async (id: string) => {
    try {
      const { error } = await supabase
        .from("components")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setComponents(components.filter((c) => c.id !== id));
      toast.success("Component deleted");
    } catch (error) {
      console.error("Error deleting component:", error);
      toast.error("Failed to delete component");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
    toast.success("Signed out successfully");
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    return date.toLocaleDateString();
  };

  const filteredComponents = components.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
  );

  const filteredSnippets = starterSnippets.filter(
    (s) =>
      (selectedCategory === "all" || s.category === selectedCategory) &&
      (s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleCopySnippet = (snippet: StarterSnippet) => {
    navigator.clipboard.writeText(snippet.code);
    toast.success(`${snippet.name} copied to clipboard!`);
  };

  const handleSaveSnippet = async (snippet: StarterSnippet) => {
    if (!user) {
      toast.error("Please sign in to save components");
      return;
    }

    // Check usage limits
    if (!canCreateComponent) {
      setShowUpgradeDialog(true);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("components")
        .insert({
          name: snippet.name,
          description: snippet.description,
          code: snippet.code,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      setComponents([data, ...components]);
      toast.success(`${snippet.name} saved to your library!`);
      
      // Refresh usage counts
      refreshUsage();
    } catch (error) {
      console.error("Error saving snippet:", error);
      toast.error("Failed to save component");
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar onSignOut={handleSignOut} />

        <main className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 border-b border-border flex items-center justify-between px-6 glass-panel">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h1 className="text-xl font-semibold">Component Library</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search components..."
                  className="pl-10 w-64 bg-secondary/50 border-border"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="default" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    New Component
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-panel border-border max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Create New Component</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">
                        Component Name
                      </label>
                      <Input
                        placeholder="MyComponent"
                        value={newComponentName}
                        onChange={(e) => setNewComponentName(e.target.value)}
                        className="bg-secondary/50"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">
                        Description (optional)
                      </label>
                      <Input
                        placeholder="Brief description of the component"
                        value={newComponentDescription}
                        onChange={(e) => setNewComponentDescription(e.target.value)}
                        className="bg-secondary/50"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">
                        Code
                      </label>
                      <Textarea
                        placeholder="export const MyComponent = () => { ... }"
                        value={newComponentCode}
                        onChange={(e) => setNewComponentCode(e.target.value)}
                        className="bg-secondary/50 font-mono min-h-[200px] text-sm"
                      />
                    </div>
                    <Button onClick={handleCreateComponent} className="w-full" disabled={isCreating}>
                      {isCreating ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        "Create Component"
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </header>

          {/* Content */}
          <div className="flex-1 p-6 overflow-auto scrollbar-thin">
            <Tabs defaultValue="library" className="w-full">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Components</h2>
                  <p className="text-muted-foreground">
                    Save and reuse components across all your projects
                  </p>
                </div>
                <TabsList className="glass-panel">
                  <TabsTrigger value="library">My Library</TabsTrigger>
                  <TabsTrigger value="starters">Starter Snippets</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="library">
                {isLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredComponents.map((component) => (
                      <div
                        key={component.id}
                        className="group glass-panel rounded-xl overflow-hidden hover:shadow-glow transition-all duration-300 border border-transparent hover:border-primary/30"
                      >
                        <div className="p-5">
                          <div className="flex items-start justify-between mb-3">
                            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                              <Code className="w-5 h-5 text-accent" />
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-secondary rounded">
                                  <MoreVertical className="w-4 h-4 text-muted-foreground" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="glass-panel border-border">
                                <DropdownMenuItem
                                  onClick={() => handleCopyCode(component.code)}
                                  className="cursor-pointer"
                                >
                                  <Copy className="w-4 h-4 mr-2" />
                                  Copy Code
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteComponent(component.id)}
                                  className="cursor-pointer text-destructive"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                          <h3 className="font-semibold text-lg mb-1">{component.name}</h3>
                          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                            {component.description || "No description"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Created {formatTimeAgo(component.created_at)}
                          </p>
                        </div>
                        <div className="border-t border-border">
                          <pre className="p-4 text-xs font-mono text-muted-foreground bg-secondary/30 max-h-32 overflow-auto scrollbar-thin">
                            <code>{component.code.slice(0, 200)}{component.code.length > 200 ? "..." : ""}</code>
                          </pre>
                        </div>
                      </div>
                    ))}

                    {/* Create New Card */}
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                      <DialogTrigger asChild>
                        <button className="glass-panel rounded-xl p-5 border-2 border-dashed border-border hover:border-primary/50 transition-all duration-300 flex flex-col items-center justify-center min-h-[280px] group">
                          <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                            <Plus className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                          </div>
                          <span className="font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                            Create New Component
                          </span>
                        </button>
                      </DialogTrigger>
                    </Dialog>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="starters">
                {/* Category Filter */}
                <div className="flex flex-wrap gap-2 mb-6">
                  <Button
                    variant={selectedCategory === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory("all")}
                  >
                    All
                  </Button>
                  {Object.entries(snippetCategories).map(([key, { label, icon }]) => (
                    <Button
                      key={key}
                      variant={selectedCategory === key ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedCategory(key)}
                    >
                      <span className="mr-1">{icon}</span> {label}
                    </Button>
                  ))}
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredSnippets.map((snippet) => (
                    <div
                      key={snippet.id}
                      className="group glass-panel rounded-xl overflow-hidden hover:shadow-glow transition-all duration-300 border border-transparent hover:border-chart-3/30"
                    >
                      <div className="p-5">
                        <div className="flex items-start justify-between mb-3">
                          <div className="w-10 h-10 rounded-lg bg-chart-3/10 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-chart-3" />
                          </div>
                          <span className="text-xs px-2 py-1 rounded-full bg-secondary text-muted-foreground">
                            {snippetCategories[snippet.category]?.icon} {snippetCategories[snippet.category]?.label}
                          </span>
                        </div>
                        <h3 className="font-semibold text-lg mb-1">{snippet.name}</h3>
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {snippet.description}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => handleCopySnippet(snippet)}
                          >
                            <Copy className="w-3 h-3 mr-1" />
                            Copy
                          </Button>
                          <Button
                            size="sm"
                            className="flex-1"
                            onClick={() => handleSaveSnippet(snippet)}
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            Save
                          </Button>
                        </div>
                      </div>
                      <div className="border-t border-border">
                        <pre className="p-4 text-xs font-mono text-muted-foreground bg-secondary/30 max-h-32 overflow-auto scrollbar-thin">
                          <code>{snippet.code.slice(0, 200)}{snippet.code.length > 200 ? "..." : ""}</code>
                        </pre>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>

        </main>
        
        {/* Usage Sidebar */}
        <aside className="hidden xl:block w-72 border-l border-border p-6">
          <UsageMeter />
        </aside>
      </div>
      
      <UpgradeDialog
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
        message={getUpgradeMessage('component')}
        resourceType="component"
      />
    </SidebarProvider>
  );
};

export default ComponentsLibrary;
