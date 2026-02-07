import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";

const Help = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar onSignOut={handleSignOut} />
        
        <main className="flex-1 p-8 overflow-auto scrollbar-thin">
          <div className="max-w-3xl mx-auto space-y-12">
            {/* Page Title */}
            <h1 className="text-3xl font-bold text-foreground">Help</h1>

            {/* How TENEX Works */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground">How TENEX Works</h2>
              <p className="text-muted-foreground leading-relaxed">
                TENEX lets developers build applications using real code inside a unified environment. 
                You create projects, write reusable components, compose them into pages, and preview results instantly.
              </p>
            </section>

            {/* Getting Started */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground">Getting Started</h2>
              <ol className="space-y-3 text-muted-foreground">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm flex items-center justify-center font-medium">1</span>
                  <span>Create a project</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm flex items-center justify-center font-medium">2</span>
                  <span>Create a component (UI or logic)</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm flex items-center justify-center font-medium">3</span>
                  <span>Write and save code</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm flex items-center justify-center font-medium">4</span>
                  <span>Add components to a page</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm flex items-center justify-center font-medium">5</span>
                  <span>Preview the result</span>
                </li>
              </ol>
            </section>

            {/* Core Concepts */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground">Core Concepts</h2>
              <dl className="space-y-4">
                <div className="border-l-2 border-border pl-4">
                  <dt className="font-medium text-foreground">Project</dt>
                  <dd className="text-muted-foreground text-sm mt-1">A container for your application</dd>
                </div>
                <div className="border-l-2 border-border pl-4">
                  <dt className="font-medium text-foreground">Component</dt>
                  <dd className="text-muted-foreground text-sm mt-1">Reusable frontend or logic code</dd>
                </div>
                <div className="border-l-2 border-border pl-4">
                  <dt className="font-medium text-foreground">Page</dt>
                  <dd className="text-muted-foreground text-sm mt-1">Where components are composed</dd>
                </div>
                <div className="border-l-2 border-border pl-4">
                  <dt className="font-medium text-foreground">Preview</dt>
                  <dd className="text-muted-foreground text-sm mt-1">A live view of your app</dd>
                </div>
              </dl>
            </section>

            {/* Phase 1 Limitations */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground">Phase 1 Limitations</h2>
              <ul className="space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-muted-foreground/50 mt-1">—</span>
                  <span>No team collaboration yet</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-muted-foreground/50 mt-1">—</span>
                  <span>No advanced UI builder</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-muted-foreground/50 mt-1">—</span>
                  <span>No backend database logic</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-muted-foreground/50 mt-1">—</span>
                  <span>Preview is for development only</span>
                </li>
              </ul>
            </section>

            {/* Common Issues */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-foreground">Common Issues</h2>
              <div className="space-y-6">
                <div className="space-y-2">
                  <h3 className="font-medium text-foreground">Why is my preview blank?</h3>
                  <p className="text-muted-foreground text-sm">
                    Check that your page has at least one component added. Ensure the component code compiles without errors.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium text-foreground">Why can't I see my component?</h3>
                  <p className="text-muted-foreground text-sm">
                    Verify the component is saved and added to the current page. Check for any syntax errors in the code editor.
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium text-foreground">Why didn't my code save?</h3>
                  <p className="text-muted-foreground text-sm">
                    Ensure you clicked the save button or used the keyboard shortcut. Check your network connection if the issue persists.
                  </p>
                </div>
              </div>
            </section>

            {/* Feedback & Support */}
            <section className="space-y-4 pb-8">
              <h2 className="text-xl font-semibold text-foreground">Feedback & Support</h2>
              <p className="text-muted-foreground">
                Found a bug or have feedback? Contact us via email or open an issue.
              </p>
            </section>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default Help;
