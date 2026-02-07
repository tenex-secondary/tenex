import { Users, Code2, Layers, Zap } from "lucide-react";

const stats = [
  {
    icon: Users,
    value: "500+",
    label: "Beta Users",
    description: "Early adopters",
  },
  {
    icon: Code2,
    value: "10K+",
    label: "Lines Written",
    description: "And counting",
  },
  {
    icon: Layers,
    value: "2K+",
    label: "Components",
    description: "Saved & shared",
  },
  {
    icon: Zap,
    value: "< 100ms",
    label: "Preview Speed",
    description: "Lightning fast",
  },
];

export function Stats() {
  return (
    <section className="py-20 relative border-y border-border bg-gradient-subtle overflow-hidden">
      <div className="absolute inset-0 animate-shimmer" />
      <div className="container mx-auto px-6 relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-5xl mx-auto">
          {stats.map((stat, index) => (
            <div 
              key={index} 
              className="text-center group animate-scale-in hover-lift cursor-default"
              style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'both' }}
            >
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-zinc-800 mb-4 group-hover:bg-zinc-700 group-hover:scale-110 transition-all duration-300">
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div className="text-3xl md:text-4xl font-bold text-white mb-1">
                {stat.value}
              </div>
              <div className="text-sm font-medium text-white mb-1">
                {stat.label}
              </div>
              <div className="text-xs text-zinc-400">
                {stat.description}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
