import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { PROJECT_TEMPLATES, TEMPLATE_CATEGORIES, LANGUAGES, ProjectTemplate } from "@/data/projectTemplates";
import { useUsageLimits } from "@/hooks/useUsageLimits";
import { UpgradeDialog } from "@/components/UpgradeDialog";
import { cn } from "@/lib/utils";

const Templates = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTemplate, setSelectedTemplate] = useState<ProjectTemplate | null>(null);
  const [projectName, setProjectName] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("react");
  const [isCreating, setIsCreating] = useState(false);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  
  const { canCreateProject, getUpgradeMessage, refreshUsage } = useUsageLimits();

  const filteredTemplates = PROJECT_TEMPLATES.filter((template) => {
    const matchesSearch = 
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSelectTemplate = (template: ProjectTemplate) => {
    setSelectedTemplate(template);
    setProjectName(`My ${template.name}`);
    setSelectedLanguage(template.language);
  };

  const handleCreateProject = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (!user) {
      toast.error("Please sign in to create a project");
      navigate("/auth");
      return;
    }

    if (!canCreateProject) {
      setSelectedTemplate(null);
      setShowUpgradeDialog(true);
      return;
    }

    setIsCreating(true);
    try {
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .insert({
          name: projectName,
          description: selectedTemplate?.description || "",
          user_id: user.id,
          language: selectedLanguage,
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Create initial page with template code
      const { error: pageError } = await supabase
        .from("pages")
        .insert({
          name: "index." + (selectedLanguage === "python" ? "py" : selectedLanguage === "html" ? "html" : "tsx"),
          content: selectedTemplate?.code || "// Start coding here",
          project_id: projectData.id,
          user_id: user.id,
        });

      if (pageError) throw pageError;

      toast.success("Project created successfully!");
      refreshUsage();
      navigate(`/project/${projectData.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsCreating(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar onSignOut={handleSignOut} />
        
        <main className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 border-b border-border flex items-center justify-between px-6 glass-panel">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <Link to="/projects">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Projects
                </Button>
              </Link>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search templates..."
                className="pl-10 w-80 bg-secondary/50 border-border"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </header>

          {/* Hero */}
          <div className="bg-gradient-to-br from-zinc-900 via-background to-zinc-800 px-6 py-12 border-b border-border">
            <div className="max-w-4xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-800 rounded-full text-zinc-300 text-sm font-medium mb-4">
                <Sparkles className="w-4 h-4" />
                Project Templates
              </div>
              <h1 className="text-4xl font-bold mb-4">Start with a Template</h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Choose from our collection of pre-built templates to kickstart your project. 
                Each template is designed to help you get started faster.
              </p>
            </div>
          </div>

          {/* Categories */}
          <div className="px-6 py-4 border-b border-border bg-card/30">
            <div className="flex gap-2 overflow-x-auto scrollbar-thin">
              {TEMPLATE_CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                    selectedCategory === category.id
                      ? "bg-black text-white"
                      : "bg-secondary hover:bg-secondary/80 text-muted-foreground"
                  )}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {/* Templates Grid */}
          <div className="flex-1 p-6 overflow-auto">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleSelectTemplate(template)}
                  className="group glass-panel rounded-xl p-5 text-left hover:bg-card/90 transition-all duration-300 hover:shadow-glow border border-transparent hover:border-zinc-600"
                >
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                      <template.icon className="w-6 h-6 text-zinc-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-0.5 bg-secondary rounded-full text-muted-foreground">
                          {template.category}
                        </span>
                        <span className="text-xs">
                          {LANGUAGES.find(l => l.id === template.language)?.icon}
                        </span>
                      </div>
                    </div>
                  </div>
                  <h3 className="font-semibold mb-1 group-hover:text-white transition-colors">
                    {template.name}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {template.description}
                  </p>
                </button>
              ))}
            </div>

            {filteredTemplates.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                <Search className="w-12 h-12 mb-4 opacity-20" />
                <p>No templates found matching your search.</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Create Project Dialog */}
      <Dialog open={!!selectedTemplate} onOpenChange={(open) => !open && setSelectedTemplate(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedTemplate && (
                <>
                  <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center">
                    <selectedTemplate.icon className="w-5 h-5 text-zinc-400" />
                  </div>
                  Create from {selectedTemplate.name}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 mt-4">
            {/* Project Name */}
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">
                Project Name
              </label>
              <Input
                placeholder="My Awesome Project"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="bg-secondary/50"
              />
            </div>

            {/* Language Selection */}
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-3 block">
                Programming Language
              </label>
              <div className="grid grid-cols-3 gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => setSelectedLanguage(lang.id)}
                    className={cn(
                      "p-3 rounded-lg border-2 text-left transition-all",
                      selectedLanguage === lang.id
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <span className="text-2xl block mb-1">{lang.icon}</span>
                    <span className="text-xs font-medium">{lang.name}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                This helps the editor provide better syntax highlighting and code suggestions.
              </p>
            </div>

            <Button onClick={handleCreateProject} className="w-full" disabled={isCreating}>
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Create Project
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <UpgradeDialog
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
        message={getUpgradeMessage('project')}
        resourceType="project"
      />
    </SidebarProvider>
  );
};

export default Templates;
