import { Rocket, Globe, Palette, Code, Users, Briefcase } from "lucide-react";

const useCases = [
  {
    icon: Rocket,
    title: "Rapid Prototyping",
    description: "Turn ideas into interactive prototypes in minutes, not days. Perfect for validating concepts before full development.",
  },
  {
    icon: Globe,
    title: "Landing Pages",
    description: "Build stunning landing pages with real React components. Export and deploy anywhere you want.",
  },
  {
    icon: Palette,
    title: "Design Systems",
    description: "Create and maintain a consistent component library. Share across projects and team members.",
  },
  {
    icon: Code,
    title: "Code Snippets",
    description: "Save reusable code patterns and components. Build your personal library of solutions.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Work together on projects in real-time. Share access with teammates and clients easily.",
  },
  {
    icon: Briefcase,
    title: "Client Demos",
    description: "Create interactive demos for clients. Show real code that can be taken to production.",
  },
];

export function UseCases() {
  return (
    <section className="py-32 relative">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16 animate-fade-in">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Built for <span className="bg-gradient-to-r from-white via-zinc-300 to-white bg-clip-text text-transparent">every use case</span>
          </h2>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
            Whether you're building for yourself or your team, Tenex adapts to your workflow
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {useCases.map((useCase, index) => (
            <div
              key={index}
              className="glass-panel rounded-xl p-6 hover:bg-zinc-800/80 transition-all duration-300 hover:scale-[1.02] group cursor-default animate-scale-in"
              style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'both' }}
            >
              <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-zinc-700 transition-all duration-300">
                <useCase.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-white">{useCase.title}</h3>
              <p className="text-zinc-400 leading-relaxed text-sm">
                {useCase.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
