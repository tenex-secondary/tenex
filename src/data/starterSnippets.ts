export interface StarterSnippet {
  id: string;
  name: string;
  description: string;
  category: "ui" | "layout" | "form" | "data" | "animation";
  code: string;
}

export const starterSnippets: StarterSnippet[] = [
  {
    id: "hero-section",
    name: "Hero Section",
    description: "A responsive hero section with headline, description, and CTA buttons",
    category: "layout",
    code: `const HeroSection = () => {
  return (
    <section className="min-h-[80vh] flex items-center justify-center px-6 py-20">
      <div className="max-w-4xl text-center space-y-8">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
          Build Something
          <span className="text-primary"> Amazing</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Create beautiful, modern web applications with ease.
          Start your journey today.
        </p>
        <div className="flex flex-wrap gap-4 justify-center">
          <button className="px-8 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition">
            Get Started
          </button>
          <button className="px-8 py-3 border border-border rounded-lg font-medium hover:bg-secondary transition">
            Learn More
          </button>
        </div>
      </div>
    </section>
  );
};`,
  },
  {
    id: "feature-grid",
    name: "Feature Grid",
    description: "A 3-column grid for showcasing features or services",
    category: "layout",
    code: `const FeatureGrid = () => {
  const features = [
    { icon: "⚡", title: "Fast", description: "Lightning fast performance" },
    { icon: "🔒", title: "Secure", description: "Enterprise-grade security" },
    { icon: "📱", title: "Responsive", description: "Works on all devices" },
  ];

  return (
    <section className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12">Features</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, i) => (
            <div key={i} className="p-6 rounded-xl bg-card border border-border hover:border-primary/50 transition">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};`,
  },
  {
    id: "pricing-card",
    name: "Pricing Card",
    description: "A pricing card component with features list",
    category: "ui",
    code: `const PricingCard = ({ 
  title = "Pro", 
  price = "$29", 
  features = ["Unlimited projects", "Priority support", "Advanced analytics"],
  popular = false 
}) => {
  return (
    <div className={\`p-8 rounded-2xl border \${popular ? 'border-primary bg-primary/5' : 'border-border'}\`}>
      {popular && (
        <span className="text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">
          Most Popular
        </span>
      )}
      <h3 className="text-2xl font-bold mt-4">{title}</h3>
      <div className="mt-4 mb-6">
        <span className="text-4xl font-bold">{price}</span>
        <span className="text-muted-foreground">/month</span>
      </div>
      <ul className="space-y-3 mb-8">
        {features.map((feature, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="text-primary">✓</span>
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <button className={\`w-full py-3 rounded-lg font-medium transition \${
        popular 
          ? 'bg-primary text-primary-foreground hover:opacity-90' 
          : 'border border-border hover:bg-secondary'
      }\`}>
        Get Started
      </button>
    </div>
  );
};`,
  },
  {
    id: "contact-form",
    name: "Contact Form",
    description: "A simple contact form with validation-ready structure",
    category: "form",
    code: `const ContactForm = () => {
  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle form submission
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">Name</label>
        <input 
          type="text" 
          className="w-full px-4 py-3 rounded-lg bg-secondary border border-border focus:border-primary focus:outline-none transition"
          placeholder="Your name"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-2">Email</label>
        <input 
          type="email" 
          className="w-full px-4 py-3 rounded-lg bg-secondary border border-border focus:border-primary focus:outline-none transition"
          placeholder="you@example.com"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-2">Message</label>
        <textarea 
          rows={4}
          className="w-full px-4 py-3 rounded-lg bg-secondary border border-border focus:border-primary focus:outline-none transition resize-none"
          placeholder="Your message..."
        />
      </div>
      <button 
        type="submit"
        className="w-full py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition"
      >
        Send Message
      </button>
    </form>
  );
};`,
  },
  {
    id: "stats-section",
    name: "Stats Section",
    description: "Display key metrics or statistics in a row",
    category: "data",
    code: `const StatsSection = () => {
  const stats = [
    { value: "10K+", label: "Users" },
    { value: "99.9%", label: "Uptime" },
    { value: "24/7", label: "Support" },
    { value: "150+", label: "Countries" },
  ];

  return (
    <section className="py-16 px-6 bg-secondary/30">
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-4xl font-bold text-primary">{stat.value}</div>
              <div className="text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};`,
  },
  {
    id: "testimonial-card",
    name: "Testimonial Card",
    description: "A testimonial card with avatar and quote",
    category: "ui",
    code: `const TestimonialCard = ({
  quote = "This product has completely transformed how we work.",
  author = "Jane Doe",
  role = "CEO at Company",
  avatar = "https://i.pravatar.cc/100"
}) => {
  return (
    <div className="p-8 rounded-2xl bg-card border border-border">
      <p className="text-lg italic text-muted-foreground mb-6">"{quote}"</p>
      <div className="flex items-center gap-4">
        <img 
          src={avatar} 
          alt={author}
          className="w-12 h-12 rounded-full object-cover"
        />
        <div>
          <div className="font-semibold">{author}</div>
          <div className="text-sm text-muted-foreground">{role}</div>
        </div>
      </div>
    </div>
  );
};`,
  },
  {
    id: "navbar",
    name: "Navigation Bar",
    description: "A responsive navigation bar with mobile menu",
    category: "layout",
    code: `import { useState } from 'react';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  
  const links = [
    { label: "Home", href: "/" },
    { label: "Features", href: "/features" },
    { label: "Pricing", href: "/pricing" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <a href="/" className="text-xl font-bold">Logo</a>
          
          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            {links.map((link) => (
              <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground transition">
                {link.label}
              </a>
            ))}
            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition">
              Sign Up
            </button>
          </div>

          {/* Mobile Toggle */}
          <button onClick={() => setIsOpen(!isOpen)} className="md:hidden p-2">
            <span className="text-2xl">{isOpen ? '✕' : '☰'}</span>
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden pt-4 pb-2 space-y-2">
            {links.map((link) => (
              <a key={link.href} href={link.href} className="block py-2 text-muted-foreground hover:text-foreground">
                {link.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
};`,
  },
  {
    id: "fade-in-animation",
    name: "Fade In Animation",
    description: "A wrapper component that animates children on scroll",
    category: "animation",
    code: `import { useEffect, useRef, useState } from 'react';

const FadeIn = ({ children, delay = 0 }) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setIsVisible(true), delay);
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [delay]);

  return (
    <div
      ref={ref}
      className={\`transition-all duration-700 \${
        isVisible 
          ? 'opacity-100 translate-y-0' 
          : 'opacity-0 translate-y-8'
      }\`}
    >
      {children}
    </div>
  );
};

// Usage:
// <FadeIn delay={200}>
//   <YourComponent />
// </FadeIn>`,
  },
  {
    id: "data-table",
    name: "Data Table",
    description: "A simple responsive data table component",
    category: "data",
    code: `const DataTable = ({ data = [], columns = [] }) => {
  // Example usage:
  // const columns = [
  //   { key: 'name', label: 'Name' },
  //   { key: 'email', label: 'Email' },
  //   { key: 'status', label: 'Status' }
  // ];
  // const data = [
  //   { name: 'John', email: 'john@example.com', status: 'Active' }
  // ];

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full">
        <thead className="bg-secondary/50">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-6 py-3 text-left text-sm font-medium text-muted-foreground">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((row, i) => (
            <tr key={i} className="hover:bg-secondary/30 transition">
              {columns.map((col) => (
                <td key={col.key} className="px-6 py-4 text-sm">
                  {row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};`,
  },
  {
    id: "modal",
    name: "Modal Dialog",
    description: "A reusable modal/dialog component",
    category: "ui",
    code: `const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative z-10 w-full max-w-lg mx-4 p-6 rounded-2xl bg-card border border-border shadow-xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-secondary transition"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

// Usage:
// const [isOpen, setIsOpen] = useState(false);
// <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="My Modal">
//   <p>Modal content here</p>
// </Modal>`,
  },
];

export const snippetCategories = {
  ui: { label: "UI Components", icon: "🎨" },
  layout: { label: "Layout", icon: "📐" },
  form: { label: "Forms", icon: "📝" },
  data: { label: "Data Display", icon: "📊" },
  animation: { label: "Animations", icon: "✨" },
};
