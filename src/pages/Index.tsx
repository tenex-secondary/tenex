import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Code2, Layers, Zap, Terminal, ArrowRight, Sparkles, Box, Eye, Shield, Workflow, Wand2, MessageSquare, Brain } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Testimonials } from "@/components/landing/Testimonials";
import { Stats } from "@/components/landing/Stats";
import { UseCases } from "@/components/landing/UseCases";
import { PricingPreview } from "@/components/landing/PricingPreview";
import { TechStack } from "@/components/landing/TechStack";
import { TerminalLogo } from "@/components/TerminalLogo";

const Index = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  // Redirect logged-in users to dashboard
  useEffect(() => {
    if (!isLoading && user) {
      navigate("/dashboard");
    }
  }, [user, isLoading, navigate]);

  // Don't render landing page if logged in (will redirect)
  if (user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-border/50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <TerminalLogo size={32} />
            <span className="text-xl font-bold tracking-tight">Tenex</span>
          </Link>
          <div className="hidden md:flex items-center gap-6">
            <Link to="/pricing" className="text-sm text-zinc-400 hover:text-white transition-colors">
              Pricing
            </Link>
            <a href="#features" className="text-sm text-zinc-400 hover:text-white transition-colors">
              Features
            </a>
            <a href="#use-cases" className="text-sm text-zinc-400 hover:text-white transition-colors">
              Use Cases
            </a>
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <Link to="/dashboard">
                <Button variant="hero" size="sm">Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/auth">
                  <Button variant="ghost" size="sm">Login</Button>
                </Link>
                <Link to="/auth?mode=signup">
                  <Button variant="hero" size="sm">Sign Up Free</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-16">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-gradient-glow opacity-50" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-zinc-500/10 rounded-full blur-[128px] animate-pulse-glow" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-zinc-400/10 rounded-full blur-[96px] animate-pulse-glow" style={{ animationDelay: '1s' }} />
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(hsl(var(--border)/0.3)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border)/0.3)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />

        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel mb-8 text-sm text-zinc-300 animate-fade-in hover-glow cursor-default border border-zinc-700">
              <Wand2 className="w-4 h-4 text-white animate-pulse" />
              <span>✨ AI-Powered Development — Just Describe What You Want</span>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 animate-slide-up text-white">
              Describe. Generate.
              <br />
              <span className="bg-gradient-to-r from-white via-zinc-400 to-white bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]">Ship Instantly.</span>
            </h1>
            
            <p className="text-xl text-zinc-400 mb-10 max-w-2xl mx-auto leading-relaxed animate-fade-in stagger-2" style={{ animationFillMode: 'both' }}>
              Build apps by describing what you want in plain English. Our AI writes the code, you see it live instantly. No boilerplate, no setup — just your ideas turning into reality.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-scale-in stagger-3" style={{ animationFillMode: 'both' }}>
              <Link to={user ? "/dashboard" : "/auth"}>
                <Button variant="hero" size="xl" className="group hover-lift">
                  {user ? "Go to Dashboard" : "Start Vibe Coding"}
                  <Wand2 className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button variant="outline" size="xl" className="hover-lift">
                  See How It Works
                </Button>
              </Link>
            </div>

            {/* Trust Badges */}
            <div className="flex items-center justify-center gap-6 mt-10 text-sm text-zinc-400 animate-fade-in stagger-4" style={{ animationFillMode: 'both' }}>
              <div className="flex items-center gap-2 hover:text-white transition-colors">
                <Brain className="w-4 h-4 text-white" />
                <span>Powered by Groq AI</span>
              </div>
              <div className="flex items-center gap-2 hover:text-white transition-colors">
                <Zap className="w-4 h-4 text-green-400" />
                <span>Instant Live Preview</span>
              </div>
            </div>
          </div>

          {/* Code Preview */}
          <div className="mt-20 max-w-4xl mx-auto animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <div className="gradient-border shadow-elevated rounded-xl overflow-hidden hover:scale-[1.02] transition-transform duration-500">
              <div className="bg-card p-1">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500" />
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                  </div>
                  <span className="text-xs text-zinc-400 font-mono ml-2">components/Button.tsx</span>
                </div>
                <pre className="p-6 text-sm font-mono overflow-x-auto scrollbar-thin">
                  <code className="text-zinc-300">
                    <span className="text-purple-400">import</span> {"{".replace('{', '{')} <span className="text-cyan-400">motion</span> {"}".replace('}', '}')} <span className="text-purple-400">from</span> <span className="text-green-400">'framer-motion'</span>;{"\n\n"}
                    <span className="text-purple-400">export const</span> <span className="text-yellow-400">Button</span> = {"({ children }) => {".replace('{', '{')}{"\n"}
                    {"  "}<span className="text-purple-400">return</span> ({"\n"}
                    {"    "}&lt;<span className="text-cyan-400">motion.button</span>{"\n"}
                    {"      "}<span className="text-orange-400">whileHover</span>={"{{ scale: 1.05 }}"}{"\n"}
                    {"      "}<span className="text-orange-400">className</span>=<span className="text-green-400">"btn-primary"</span>{"\n"}
                    {"    "}{">"}{"\n"}
                    {"      {"}<span className="text-white">children</span>{"}"}{"\n"}
                    {"    "}&lt;/<span className="text-cyan-400">motion.button</span>&gt;{"\n"}
                    {"  )"};{"\n"}
                    {"}"};
                  </code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <Stats />

      {/* Features Section */}
      <section id="features" className="py-32 relative">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16 animate-fade-in">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              AI meets <span className="bg-gradient-to-r from-white via-zinc-300 to-white bg-clip-text text-transparent">real code</span>
            </h2>
            <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
              Not just suggestions — full components generated and rendered instantly
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <FeatureCard
              icon={Wand2}
              title="Vibe Coding"
              description="Describe what you want in plain English. AI generates production-ready React components instantly."
              delay={0}
            />
            <FeatureCard
              icon={Zap}
              title="Live Preview"
              description="See your AI-generated code running immediately. No build steps, no waiting — instant feedback."
              delay={1}
            />
            <FeatureCard
              icon={Code2}
              title="Real Code Output"
              description="Get actual TypeScript/React code you can edit, learn from, and export. Not locked-in templates."
              delay={2}
            />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-32 relative bg-gradient-subtle">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16 animate-fade-in">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Idea to app in <span className="bg-gradient-to-r from-white via-zinc-300 to-white bg-clip-text text-transparent">seconds</span>
            </h2>
            <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
              The fastest way to build React applications
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <StepCard
              number="01"
              icon={MessageSquare}
              title="Describe Your Idea"
              description="Tell the AI what you want to build in plain English. Be as detailed or simple as you like."
              delay={0}
            />
            <StepCard
              number="02"
              icon={Wand2}
              title="AI Generates Code"
              description="Watch as production-ready React components are created in real-time with proper TypeScript types."
              delay={1}
            />
            <StepCard
              number="03"
              icon={Eye}
              title="See It Live"
              description="Your app renders instantly. Iterate with follow-up prompts or edit the code directly."
              delay={2}
            />
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <TechStack />

      {/* Use Cases Section */}
      <div id="use-cases">
        <UseCases />
      </div>

      {/* Testimonials */}
      <Testimonials />

      {/* Pricing Preview */}
      <PricingPreview />

      {/* CTA Section */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-glow opacity-30" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-zinc-500/10 rounded-full blur-[120px] animate-pulse-glow" />
        <div className="container mx-auto px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel mb-6 text-sm animate-fade-in">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-zinc-400">Thousands of components generated daily</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 animate-slide-up">
            Stop writing boilerplate. <span className="bg-gradient-to-r from-white via-zinc-300 to-white bg-clip-text text-transparent">Start vibing.</span>
          </h2>
          <p className="text-zinc-400 text-lg mb-10 max-w-xl mx-auto animate-fade-in">
            Join developers who are building 10x faster with AI-powered vibe coding.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to={user ? "/dashboard" : "/auth"}>
              <Button variant="hero" size="xl" className="group hover-lift">
                {user ? "Go to Dashboard" : "Try Vibe Coding Free"}
                <Wand2 className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              </Button>
            </Link>
            <Link to="/help">
              <Button variant="outline" size="xl" className="hover-lift">
                Watch Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-md bg-black flex items-center justify-center">
                  <Terminal className="w-4 h-4 text-white" />
                </div>
                <span className="font-semibold">Tenex</span>
              </div>
              <p className="text-sm text-zinc-400">
                AI-powered development platform. Describe it, build it, ship it.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-white">Product</h4>
              <ul className="space-y-2 text-sm text-zinc-400">
                <li><Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                <li><a href="#use-cases" className="hover:text-foreground transition-colors">Use Cases</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-white">Resources</h4>
              <ul className="space-y-2 text-sm text-zinc-400">
                <li><Link to="/help" className="hover:text-foreground transition-colors">Documentation</Link></li>
                <li><Link to="/components" className="hover:text-foreground transition-colors">Components</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3 text-white">Company</h4>
              <ul className="space-y-2 text-sm text-zinc-400">
                <li><a href="#" className="hover:text-foreground transition-colors">About</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-zinc-400">
              © 2026 Tenex. Built for developers.
            </p>
            <div className="flex gap-6 text-sm text-zinc-400">
              <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

const FeatureCard = ({ icon: Icon, title, description, delay = 0 }: { icon: any; title: string; description: string; delay?: number }) => (
  <div 
    className="group glass-panel rounded-xl p-6 hover:bg-card/90 transition-all duration-300 hover-lift cursor-default animate-scale-in"
    style={{ animationDelay: `${delay * 0.15}s`, animationFillMode: 'both' }}
  >
    <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center mb-4 group-hover:bg-zinc-700 group-hover:scale-110 transition-all duration-300">
      <Icon className="w-6 h-6 text-zinc-300 group-hover:text-white transition-colors" />
    </div>
    <h3 className="text-xl font-semibold mb-2 text-white">{title}</h3>
    <p className="text-zinc-400 leading-relaxed">{description}</p>
  </div>
);

const StepCard = ({ number, icon: Icon, title, description, delay = 0 }: { number: string; icon: any; title: string; description: string; delay?: number }) => (
  <div 
    className="relative animate-slide-up group"
    style={{ animationDelay: `${delay * 0.2}s`, animationFillMode: 'both' }}
  >
    <div className="text-8xl font-bold text-border/50 absolute -top-8 -left-2 select-none group-hover:text-zinc-700 transition-colors duration-500">
      {number}
    </div>
    <div className="relative glass-panel rounded-xl p-6 mt-8 hover-lift">
      <div className="w-10 h-10 rounded-lg bg-black flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
        <Icon className="w-5 h-5 text-white" />
      </div>
      <h3 className="text-xl font-semibold mb-2 text-white">{title}</h3>
      <p className="text-zinc-400 leading-relaxed">{description}</p>
    </div>
  </div>
);

export default Index;
