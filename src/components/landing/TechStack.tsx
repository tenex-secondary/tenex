const technologies = [
  { name: "React", description: "Modern UI library" },
  { name: "TypeScript", description: "Type-safe code" },
  { name: "Tailwind CSS", description: "Utility-first styling" },
  { name: "Monaco Editor", description: "VS Code experience" },
  { name: "Vite", description: "Lightning-fast builds" },
  { name: "ESLint", description: "Code quality" },
];

export function TechStack() {
  return (
    <section className="py-20 relative border-y border-border">
      <div className="container mx-auto px-6">
        <div className="text-center mb-10">
          <p className="text-sm text-zinc-400 uppercase tracking-wider">
            Powered by modern technologies
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-8 max-w-4xl mx-auto">
          {technologies.map((tech, index) => (
            <div
              key={index}
              className="text-center group cursor-default animate-scale-in"
              style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'both' }}
            >
              <div className="px-6 py-3 glass-panel rounded-lg hover:bg-zinc-800/90 transition-all duration-300 hover:scale-105">
                <p className="font-semibold text-white">{tech.name}</p>
                <p className="text-xs text-zinc-400 mt-1">{tech.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
