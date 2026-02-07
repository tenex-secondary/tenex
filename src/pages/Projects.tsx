import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Plus, FolderOpen, Clock, MoreVertical, Search, Loader2, Trash2, Layout, Sparkles, FolderPlus, Upload, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUsageLimits } from "@/hooks/useUsageLimits";
import { UpgradeDialog } from "@/components/UpgradeDialog";
import { UsageMeter } from "@/components/UsageMeter";
import { PROJECT_TEMPLATES, LANGUAGES, LANGUAGE_BOILERPLATES } from "@/data/projectTemplates";
import { cn } from "@/lib/utils";

interface Project {
  id: string;
  name: string;
  description: string | null;
  updated_at: string;
  created_at: string;
}

type ProjectMode = "select" | "blank" | "template" | "upload";

// Use templates from centralized data file
const QUICK_TEMPLATES = PROJECT_TEMPLATES.slice(0, 5);

const Projects = () => {
  const { user, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDescription, setNewProjectDescription] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(PROJECT_TEMPLATES[0]);
  const [selectedLanguage, setSelectedLanguage] = useState("react");
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const [projectMode, setProjectMode] = useState<ProjectMode>("select");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  
  const { canCreateProject, getUpgradeMessage, refreshUsage } = useUsageLimits();

  const resetDialog = () => {
    setProjectMode("select");
    setNewProjectName("");
    setNewProjectDescription("");
    setSelectedTemplate(PROJECT_TEMPLATES[0]);
    setSelectedLanguage("react");
    setUploadedFiles([]);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) resetDialog();
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchProjects();
    }
  }, [user]);

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
      console.error("Error fetching projects:", error);
      toast.error("Failed to load projects");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (!user) {
      toast.error("Please sign in to create a project");
      return;
    }

    // Check usage limits
    if (!canCreateProject) {
      setIsDialogOpen(false);
      setShowUpgradeDialog(true);
      return;
    }

    setIsCreating(true);
    try {
      // Create the project with language
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .insert({
          name: newProjectName,
          description: newProjectDescription || selectedTemplate.description,
          user_id: user.id,
          language: selectedLanguage,
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Get appropriate file extension and name based on language
      let fileName = "index.tsx";
      let ext = ".tsx";
      
      switch(selectedLanguage) {
        case "react":
          fileName = "index.tsx";
          ext = ".tsx";
          break;
        case "vue":
          fileName = "App.vue";
          ext = ".vue";
          break;
        case "html":
          fileName = "index.html";
          ext = ".html";
          break;
        case "javascript":
          fileName = "index.js";
          ext = ".js";
          break;
        case "typescript":
          fileName = "index.ts";
          ext = ".ts";
          break;
        case "python":
          fileName = "main.py";
          ext = ".py";
          break;
        default:
          fileName = "index.tsx";
      }

      // Get boilerplate code for selected language
      const boilerplateCode = LANGUAGE_BOILERPLATES[selectedLanguage] || selectedTemplate.code;

      // Create initial page with language boilerplate code
      const { error: pageError } = await supabase
        .from("pages")
        .insert({
          name: fileName,
          content: boilerplateCode,
          project_id: projectData.id,
          user_id: user.id,
        });

      if (pageError) throw pageError;

      setProjects([projectData, ...projects]);
      resetDialog();
      setIsDialogOpen(false);
      toast.success("Project created successfully!");
      
      // Refresh usage counts
      refreshUsage();
      
      navigate(`/project/${projectData.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateBlankProject = async () => {
    if (!newProjectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (!user) {
      toast.error("Please sign in to create a project");
      return;
    }

    if (!canCreateProject) {
      setIsDialogOpen(false);
      setShowUpgradeDialog(true);
      return;
    }

    setIsCreating(true);
    try {
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .insert({
          name: newProjectName,
          description: newProjectDescription || "Blank project",
          user_id: user.id,
          language: "react",
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Create a minimal README file for blank projects
      const { error: pageError } = await supabase
        .from("pages")
        .insert({
          name: "README.md",
          content: `# ${newProjectName}\n\nStart building your project by creating new files and folders.\n\n## Getting Started\n\n1. Create new files using the + button in the explorer\n2. Use the terminal to simulate package installations\n3. Preview your work with the preview panel`,
          project_id: projectData.id,
          user_id: user.id,
        });

      if (pageError) throw pageError;

      setProjects([projectData, ...projects]);
      resetDialog();
      setIsDialogOpen(false);
      toast.success("Blank project created!");
      refreshUsage();
      navigate(`/project/${projectData.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsCreating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setUploadedFiles(files);
    
    if (files.length > 0 && !newProjectName) {
      const firstFile = files[0];
      // @ts-ignore - webkitRelativePath exists
      const pathParts = (firstFile.webkitRelativePath as string)?.split('/') || [];
      if (pathParts.length > 1) {
        setNewProjectName(pathParts[0]);
      } else {
        setNewProjectName(firstFile.name.replace(/\.[^/.]+$/, ""));
      }
    }
  };

  const handleCreateFromUpload = async () => {
    if (!newProjectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    if (uploadedFiles.length === 0) {
      toast.error("Please upload some files");
      return;
    }

    if (!user || !canCreateProject) {
      setIsDialogOpen(false);
      setShowUpgradeDialog(true);
      return;
    }

    setIsCreating(true);
    try {
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .insert({
          name: newProjectName,
          description: newProjectDescription || `Uploaded project with ${uploadedFiles.length} files`,
          user_id: user.id,
          language: "react",
        })
        .select()
        .single();

      if (projectError) throw projectError;

      // Read and upload each file
      for (const file of uploadedFiles) {
        try {
          const content = await file.text();
          // @ts-ignore - webkitRelativePath exists for folder uploads
          const relativePath = file.webkitRelativePath || file.name;
          
          await supabase.from("pages").insert({
            name: relativePath,
            content: content,
            project_id: projectData.id,
            user_id: user.id,
          });
        } catch (fileError) {
          console.error("Error uploading file:", file.name, fileError);
        }
      }

      setProjects([projectData, ...projects]);
      resetDialog();
      setIsDialogOpen(false);
      toast.success(`Project created with ${uploadedFiles.length} files!`);
      refreshUsage();
      navigate(`/project/${projectData.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      const { error } = await supabase
        .from("projects")
        .delete()
        .eq("id", projectId);

      if (error) throw error;

      setProjects(projects.filter((p) => p.id !== projectId));
      toast.success("Project deleted");
    } catch (error) {
      console.error("Error deleting project:", error);
      toast.error("Failed to delete project");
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

  const filteredProjects = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
  );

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
        
        <main className="flex-1 flex flex-col">
          {/* Header */}
          <header className="h-16 border-b border-border flex items-center justify-between px-6 glass-panel">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h1 className="text-xl font-semibold">Projects</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search projects..."
                  className="pl-10 w-64 bg-secondary/50 border-border"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
                <DialogTrigger asChild>
                  <Button variant="default" size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    New Project
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-panel border-border max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {projectMode === "select" ? "Create New Project" : 
                       projectMode === "blank" ? "Blank Project" :
                       projectMode === "upload" ? "Upload Project" : "From Template"}
                    </DialogTitle>
                  </DialogHeader>
                  
                  {/* Mode Selection */}
                  {projectMode === "select" && (
                    <div className="space-y-4 mt-4">
                      <p className="text-sm text-muted-foreground">How would you like to start?</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Blank Project */}
                        <button
                          onClick={() => setProjectMode("blank")}
                          className="p-6 rounded-xl border-2 border-border hover:border-zinc-500 hover:bg-zinc-800/50 transition-all text-left group"
                        >
                          <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mb-4 group-hover:bg-zinc-700">
                            <FolderPlus className="w-6 h-6 text-zinc-400" />
                          </div>
                          <h3 className="font-semibold mb-1">Blank Project</h3>
                          <p className="text-sm text-muted-foreground">
                            Start from scratch. Create your own files and folders.
                          </p>
                        </button>

                        {/* From Template */}
                        <button
                          onClick={() => setProjectMode("template")}
                          className="p-6 rounded-xl border-2 border-border hover:border-zinc-500 hover:bg-zinc-800/50 transition-all text-left group"
                        >
                          <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mb-4 group-hover:bg-zinc-700">
                            <Sparkles className="w-6 h-6 text-zinc-400" />
                          </div>
                          <h3 className="font-semibold mb-1">From Template</h3>
                          <p className="text-sm text-muted-foreground">
                            Start with pre-built boilerplate code.
                          </p>
                        </button>

                        {/* Upload Files */}
                        <button
                          onClick={() => setProjectMode("upload")}
                          className="p-6 rounded-xl border-2 border-border hover:border-zinc-500 hover:bg-zinc-800/50 transition-all text-left group"
                        >
                          <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center mb-4 group-hover:bg-zinc-700">
                            <Upload className="w-6 h-6 text-zinc-400" />
                          </div>
                          <h3 className="font-semibold mb-1">Upload Files</h3>
                          <p className="text-sm text-muted-foreground">
                            Import an existing project from your computer.
                          </p>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Blank Project Mode */}
                  {projectMode === "blank" && (
                    <div className="space-y-6 mt-4">
                      <button
                        onClick={() => setProjectMode("select")}
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                      </button>

                      <div className="text-center py-4">
                        <div className="w-16 h-16 rounded-xl bg-zinc-800 flex items-center justify-center mx-auto mb-4">
                          <FolderPlus className="w-8 h-8 text-zinc-400" />
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Start with an empty workspace. Create files and folders as you need.
                        </p>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-2 block">
                          Project Name
                        </label>
                        <Input
                          placeholder="my-awesome-project"
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                          className="bg-secondary/50"
                          autoFocus
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-2 block">
                          Description (optional)
                        </label>
                        <Textarea
                          placeholder="What are you building?"
                          value={newProjectDescription}
                          onChange={(e) => setNewProjectDescription(e.target.value)}
                          className="bg-secondary/50"
                          rows={2}
                        />
                      </div>

                      <Button onClick={handleCreateBlankProject} className="w-full" disabled={isCreating}>
                        {isCreating ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          <>
                            <FolderPlus className="w-4 h-4 mr-2" />
                            Create Blank Project
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {/* Upload Mode */}
                  {projectMode === "upload" && (
                    <div className="space-y-6 mt-4">
                      <button
                        onClick={() => setProjectMode("select")}
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                      </button>

                      <div className="text-center py-4">
                        <div className="w-16 h-16 rounded-xl bg-zinc-800 flex items-center justify-center mx-auto mb-4">
                          <Upload className="w-8 h-8 text-zinc-400" />
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Select files or a folder from your computer to import.
                        </p>
                      </div>

                      {/* File Upload Area */}
                      <div className="space-y-4">
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-zinc-500 hover:bg-zinc-800/30 transition-all"
                        >
                          <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                          <p className="text-sm font-medium mb-1">Upload Files or Folder</p>
                          <p className="text-xs text-muted-foreground">Select individual files or a folder to import</p>
                          <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            className="hidden"
                            onChange={handleFileUpload}
                          />
                        </div>
                        
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground mb-2">or</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const folderInput = document.createElement('input');
                              folderInput.type = 'file';
                              folderInput.multiple = true;
                              // @ts-ignore
                              folderInput.webkitdirectory = '';
                              folderInput.onchange = (e) => handleFileUpload(e as any);
                              folderInput.click();
                            }}
                          >
                            <FolderPlus className="w-4 h-4 mr-2" />
                            Upload Folder
                          </Button>
                        </div>
                      </div>

                      {uploadedFiles.length > 0 && (
                        <div className="bg-secondary/30 rounded-lg p-3">
                          <p className="text-sm font-medium mb-2">{uploadedFiles.length} files selected</p>
                          <div className="max-h-32 overflow-y-auto space-y-1">
                            {uploadedFiles.slice(0, 10).map((file, i) => (
                              <p key={i} className="text-xs text-muted-foreground truncate">
                                {/* @ts-ignore */}
                                {file.webkitRelativePath || file.name}
                              </p>
                            ))}
                            {uploadedFiles.length > 10 && (
                              <p className="text-xs text-muted-foreground">
                                ...and {uploadedFiles.length - 10} more
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-2 block">
                          Project Name
                        </label>
                        <Input
                          placeholder="my-project"
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                          className="bg-secondary/50"
                        />
                      </div>

                      <Button onClick={handleCreateFromUpload} className="w-full" disabled={isCreating || uploadedFiles.length === 0}>
                        {isCreating ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4 mr-2" />
                            Upload & Create Project
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  {/* Template Mode */}
                  {projectMode === "template" && (
                    <div className="space-y-6 mt-4">
                      <button
                        onClick={() => setProjectMode("select")}
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                      </button>

                      {/* Language Selection */}
                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-3 block">
                          Select Language
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                          {LANGUAGES.map((lang) => (
                            <button
                              key={lang.id}
                              onClick={() => setSelectedLanguage(lang.id)}
                              className={`p-4 rounded-lg border-2 text-left transition-all flex flex-col items-center gap-2 ${
                                selectedLanguage === lang.id
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-primary/50"
                              }`}
                            >
                              <span className="text-2xl">{lang.icon}</span>
                              <p className="font-medium text-sm text-center">{lang.name}</p>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Template Selection */}
                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-3 block">
                          Choose a Template
                        </label>
                        <div className="grid grid-cols-3 gap-3">
                          {PROJECT_TEMPLATES.map((template) => (
                            <button
                              key={template.id}
                              onClick={() => setSelectedTemplate(template)}
                              className={`p-4 rounded-lg border-2 text-left transition-all ${
                                selectedTemplate.id === template.id
                                  ? "border-zinc-500 bg-zinc-800/50"
                                  : "border-border hover:border-zinc-600"
                              }`}
                            >
                              <template.icon className="w-6 h-6 mb-2 text-zinc-400" />
                              <p className="font-medium text-sm">{template.name}</p>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {template.description}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-2 block">
                          Project Name
                        </label>
                        <Input
                          placeholder="My Awesome Project"
                          value={newProjectName}
                          onChange={(e) => setNewProjectName(e.target.value)}
                          className="bg-secondary/50"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium text-muted-foreground mb-2 block">
                          Description (optional)
                        </label>
                        <Textarea
                          placeholder="Brief description of your project"
                          value={newProjectDescription}
                          onChange={(e) => setNewProjectDescription(e.target.value)}
                          className="bg-secondary/50"
                          rows={2}
                        />
                      </div>

                      <Button onClick={handleCreateProject} className="w-full" disabled={isCreating}>
                        {isCreating ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          <>
                            Create Project with {selectedTemplate.name}
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </DialogContent>
              </Dialog>
            </div>
          </header>

          {/* Content */}
          <div className="flex-1 p-6 overflow-auto scrollbar-thin">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProjects.map((project) => (
                  <div
                    key={project.id}
                    className="group glass-panel rounded-xl p-5 hover:bg-card/90 transition-all duration-300 hover:shadow-glow border border-transparent hover:border-zinc-600"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <Link to={`/project/${project.id}`} className="flex-1">
                        <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                          <FolderOpen className="w-5 h-5 text-zinc-400" />
                        </div>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-secondary rounded">
                            <MoreVertical className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="glass-panel border-border">
                          <DropdownMenuItem
                            onClick={() => handleDeleteProject(project.id)}
                            className="cursor-pointer text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete Project
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <Link to={`/project/${project.id}`}>
                      <h3 className="font-semibold text-lg mb-1">{project.name}</h3>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                        {project.description || "No description"}
                      </p>
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Clock className="w-3 h-3 mr-1" />
                        {formatTimeAgo(project.updated_at)}
                      </div>
                    </Link>
                  </div>
                ))}

                {/* Create New Card */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <button className="glass-panel rounded-xl p-5 border-2 border-dashed border-border hover:border-zinc-500 transition-all duration-300 flex flex-col items-center justify-center min-h-[200px] group">
                      <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-4 group-hover:bg-zinc-700 transition-colors">
                        <Plus className="w-6 h-6 text-muted-foreground group-hover:text-white transition-colors" />
                      </div>
                      <span className="font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                        Create New Project
                      </span>
                    </button>
                  </DialogTrigger>
                </Dialog>
              </div>
            )}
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
        message={getUpgradeMessage('project')}
        resourceType="project"
      />
    </SidebarProvider>
  );
};

export default Projects;
