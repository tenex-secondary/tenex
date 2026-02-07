import { Star, Quote, Sparkles } from "lucide-react";

const testimonials = [
  {
    name: "Alex Rivera",
    role: "Frontend Developer",
    company: "Beta Tester",
    avatar: "AR",
    content: "Even in beta, this is incredibly promising. The Monaco editor integration feels native and the live preview is super snappy.",
    rating: 5,
  },
  {
    name: "Jordan Lee",
    role: "Indie Hacker",
    company: "Early Adopter",
    avatar: "JL",
    content: "Finally a platform where I can write real React code without all the bloat. Can't wait to see where this goes!",
    rating: 5,
  },
  {
    name: "Sam Taylor",
    role: "CS Student",
    company: "Beta User",
    avatar: "ST",
    content: "Perfect for learning and prototyping. The component library feature helps me build up my own toolkit.",
    rating: 4,
  },
  {
    name: "Casey Morgan",
    role: "Side Project Builder",
    company: "Community Member",
    avatar: "CM",
    content: "Great for quickly spinning up ideas. Looking forward to the terminal feature they're working on!",
    rating: 5,
  },
];

export function Testimonials() {
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-800 text-white text-sm mb-4">
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>Early Feedback</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            What our <span className="bg-gradient-to-r from-white via-zinc-300 to-white bg-clip-text text-transparent">beta testers</span> say
          </h2>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
            Real feedback from developers trying out Tenex
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="glass-panel rounded-xl p-6 hover:bg-card/90 transition-all duration-300 hover-lift group animate-scale-in"
              style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'both' }}
            >
              <div className="flex items-center gap-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 fill-yellow-500 text-yellow-500"
                  />
                ))}
                {[...Array(5 - testimonial.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-4 h-4 text-muted-foreground/30"
                  />
                ))}
              </div>
              
              <Quote className="w-8 h-8 text-zinc-600 mb-3 group-hover:text-zinc-500 transition-colors" />
              
              <p className="text-zinc-400 text-sm leading-relaxed mb-6">
                "{testimonial.content}"
              </p>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 flex items-center justify-center text-white text-sm font-semibold group-hover:scale-110 transition-transform">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="font-medium text-sm text-white">{testimonial.name}</p>
                  <p className="text-xs text-zinc-500">
                    {testimonial.role} • {testimonial.company}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
