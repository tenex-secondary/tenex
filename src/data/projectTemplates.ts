import { FileCode, Layout, ShoppingCart, MessageSquare, BookOpen, Globe, Gamepad2, Calculator, Image, Music } from "lucide-react";

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  icon: typeof FileCode;
  category: string;
  language: string;
  code: string;
  thumbnail?: string;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "blank",
    name: "Blank Project",
    description: "Start from scratch with a clean slate",
    icon: FileCode,
    category: "Basic",
    language: "react",
    code: `import React from 'react';

export default function App() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">Hello World! 👋</h1>
        <p className="text-gray-400 text-lg">Start building something amazing.</p>
      </div>
    </div>
  );
}`,
  },
  {
    id: "landing",
    name: "Landing Page",
    description: "Modern landing page with hero section and features",
    icon: Layout,
    category: "Marketing",
    language: "react",
    code: `import React from 'react';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-white">Brand</span>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-white/80 hover:text-white transition">Features</a>
            <a href="#pricing" className="text-white/80 hover:text-white transition">Pricing</a>
            <button className="px-4 py-2 bg-white text-indigo-600 rounded-lg font-medium hover:bg-opacity-90 transition">
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="container mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur rounded-full text-white/90 text-sm mb-8">
          ✨ Launching Soon — Join the Waitlist
        </div>
        <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
          Build Something<br />Amazing Today
        </h1>
        <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto">
          Create beautiful, responsive websites with our powerful and intuitive platform. No coding required.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button className="px-8 py-4 bg-white text-indigo-600 rounded-xl font-semibold hover:bg-opacity-90 transition shadow-lg">
            Start Free Trial →
          </button>
          <button className="px-8 py-4 border-2 border-white/30 text-white rounded-xl font-semibold hover:bg-white/10 transition">
            Watch Demo
          </button>
        </div>
      </header>

      {/* Features */}
      <section id="features" className="container mx-auto px-6 py-20">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: '⚡', title: 'Lightning Fast', desc: 'Optimized performance for the best user experience.' },
            { icon: '🔒', title: 'Secure by Default', desc: 'Enterprise-grade security built into every project.' },
            { icon: '📱', title: 'Fully Responsive', desc: 'Looks perfect on any device, any screen size.' },
          ].map((feature, i) => (
            <div key={i} className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 text-white hover:bg-white/20 transition">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-white/70">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8">
        <div className="container mx-auto px-6 text-center text-white/60">
          <p>© 2026 Brand. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}`,
  },
  {
    id: "dashboard",
    name: "Dashboard",
    description: "Admin dashboard with stats cards and activity feed",
    icon: Layout,
    category: "Application",
    language: "react",
    code: `import React from 'react';

export default function App() {
  const stats = [
    { label: 'Total Users', value: '12,345', change: '+12%', icon: '👥' },
    { label: 'Revenue', value: '$45,678', change: '+8%', icon: '💰' },
    { label: 'Orders', value: '1,234', change: '+23%', icon: '📦' },
    { label: 'Conversion', value: '3.2%', change: '+5%', icon: '📈' },
  ];

  const activities = [
    { user: 'John Doe', action: 'Created a new project', time: '2 min ago', avatar: '👨' },
    { user: 'Jane Smith', action: 'Updated settings', time: '15 min ago', avatar: '👩' },
    { user: 'Bob Wilson', action: 'Deployed to production', time: '1 hour ago', avatar: '🧔' },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <div className="flex items-center gap-4">
            <button className="px-4 py-2 text-gray-600 hover:text-gray-900 transition">Settings</button>
            <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-medium">JD</div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xl">{stat.icon}</span>
                <span className="text-green-500 text-sm font-medium">{stat.change}</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              <p className="text-gray-500 text-sm">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Content Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {/* Activity Feed */}
          <div className="md:col-span-2 bg-white rounded-xl p-6 shadow-sm">
            <h2 className="font-semibold text-lg mb-4">Recent Activity</h2>
            <div className="space-y-4">
              {activities.map((activity, i) => (
                <div key={i} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-xl">
                    {activity.avatar}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{activity.user}</p>
                    <p className="text-sm text-gray-500">{activity.action}</p>
                  </div>
                  <span className="text-xs text-gray-400">{activity.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h2 className="font-semibold text-lg mb-4">Quick Actions</h2>
            <div className="space-y-2">
              {[
                { label: 'Add User', icon: '➕' },
                { label: 'Create Report', icon: '📊' },
                { label: 'Send Message', icon: '✉️' },
                { label: 'View Analytics', icon: '📈' },
              ].map((action) => (
                <button key={action.label} className="w-full p-3 text-left rounded-lg hover:bg-indigo-50 transition flex items-center gap-3">
                  <span>{action.icon}</span>
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}`,
  },
  {
    id: "ecommerce",
    name: "E-Commerce",
    description: "Product listing with shopping cart functionality",
    icon: ShoppingCart,
    category: "Commerce",
    language: "react",
    code: `import React, { useState } from 'react';

export default function App() {
  const [cart, setCart] = useState([]);
  
  const products = [
    { id: 1, name: 'Wireless Headphones', price: 99.99, image: '🎧', rating: 4.8 },
    { id: 2, name: 'Smart Watch', price: 249.99, image: '⌚', rating: 4.6 },
    { id: 3, name: 'Laptop Stand', price: 49.99, image: '💻', rating: 4.9 },
    { id: 4, name: 'USB-C Hub', price: 79.99, image: '🔌', rating: 4.7 },
    { id: 5, name: 'Mechanical Keyboard', price: 149.99, image: '⌨️', rating: 4.8 },
    { id: 6, name: 'Webcam HD', price: 89.99, image: '📷', rating: 4.5 },
  ];

  const addToCart = (product) => {
    setCart([...cart, product]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-indigo-600">TechStore</h1>
          <div className="flex items-center gap-6">
            <input 
              type="text" 
              placeholder="Search products..." 
              className="hidden md:block px-4 py-2 bg-gray-100 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button className="relative p-2 hover:bg-gray-100 rounded-lg transition">
              <span className="text-2xl">🛒</span>
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-indigo-600 text-white text-xs rounded-full flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-12">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold mb-2">🎉 New Year Sale!</h2>
          <p className="text-white/80">Up to 50% off on selected items</p>
        </div>
      </div>

      {/* Products Grid */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold mb-8">Featured Products</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-lg transition group">
              <div className="text-6xl text-center py-8 bg-gray-100 rounded-xl mb-4 group-hover:scale-105 transition">
                {product.image}
              </div>
              <div className="flex items-center gap-1 mb-2">
                <span className="text-yellow-400">⭐</span>
                <span className="text-sm text-gray-600">{product.rating}</span>
              </div>
              <h3 className="font-semibold text-lg">{product.name}</h3>
              <p className="text-indigo-600 font-bold text-xl mt-1">\${product.price}</p>
              <button 
                onClick={() => addToCart(product)}
                className="w-full mt-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-medium"
              >
                Add to Cart
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}`,
  },
  {
    id: "chat",
    name: "Chat Interface",
    description: "Real-time chat UI with messages and input",
    icon: MessageSquare,
    category: "Application",
    language: "react",
    code: `import React, { useState } from 'react';

export default function App() {
  const [messages, setMessages] = useState([
    { id: 1, user: 'Alice', text: 'Hey! How are you?', time: '10:30 AM', isMe: false },
    { id: 2, user: 'You', text: "I'm good! Working on a new project.", time: '10:31 AM', isMe: true },
    { id: 3, user: 'Alice', text: 'That sounds exciting! Tell me more.', time: '10:32 AM', isMe: false },
    { id: 4, user: 'You', text: 'Building a chat app like this one!', time: '10:33 AM', isMe: true },
  ]);
  const [input, setInput] = useState('');

  const sendMessage = () => {
    if (!input.trim()) return;
    const newMessage = {
      id: messages.length + 1,
      user: 'You',
      text: input,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMe: true
    };
    setMessages([...messages, newMessage]);
    setInput('');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-indigo-600 text-white px-6 py-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-lg">A</div>
          <div>
            <h1 className="font-semibold">Alice</h1>
            <p className="text-sm text-white/70 flex items-center gap-1">
              <span className="w-2 h-2 bg-green-400 rounded-full"></span> Online
            </p>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 p-6 space-y-4 overflow-auto">
        {messages.map((msg) => (
          <div key={msg.id} className={\`flex \${msg.isMe ? 'justify-end' : 'justify-start'}\`}>
            <div className={\`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl \${msg.isMe ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-white shadow-sm rounded-bl-sm'}\`}>
              <p>{msg.text}</p>
              <p className={\`text-xs mt-1 \${msg.isMe ? 'text-white/60' : 'text-gray-400'}\`}>{msg.time}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="bg-white p-4 border-t shadow-lg">
        <div className="flex gap-3">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Type a message..." 
            className="flex-1 px-4 py-3 bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500" 
          />
          <button 
            onClick={sendMessage}
            className="px-6 py-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition font-medium"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}`,
  },
  {
    id: "blog",
    name: "Blog Layout",
    description: "Clean blog template with posts and sidebar",
    icon: BookOpen,
    category: "Content",
    language: "react",
    code: `import React from 'react';

export default function App() {
  const posts = [
    { id: 1, title: 'Getting Started with React', excerpt: 'Learn the fundamentals of React and build your first component...', date: 'Jan 15, 2026', readTime: '5 min', category: 'React' },
    { id: 2, title: 'CSS Grid Complete Guide', excerpt: 'Master CSS Grid layout with practical examples and best practices...', date: 'Jan 12, 2026', readTime: '8 min', category: 'CSS' },
    { id: 3, title: 'JavaScript Best Practices', excerpt: 'Write cleaner, more maintainable JavaScript code with these tips...', date: 'Jan 10, 2026', readTime: '6 min', category: 'JavaScript' },
  ];

  const categories = ['React', 'CSS', 'JavaScript', 'TypeScript', 'Node.js'];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Dev Blog</h1>
          <nav className="hidden md:flex items-center gap-6">
            <a href="#" className="text-gray-600 hover:text-gray-900 transition">Articles</a>
            <a href="#" className="text-gray-600 hover:text-gray-900 transition">About</a>
            <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">Subscribe</button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Posts */}
          <div className="md:col-span-2 space-y-8">
            {posts.map((post) => (
              <article key={post.id} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition">
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                  <span className="px-3 py-1 bg-indigo-100 text-indigo-600 rounded-full text-xs font-medium">{post.category}</span>
                  <span>{post.date}</span>
                  <span>•</span>
                  <span>{post.readTime} read</span>
                </div>
                <h2 className="text-xl font-bold mb-2 hover:text-indigo-600 cursor-pointer transition">{post.title}</h2>
                <p className="text-gray-600 mb-4">{post.excerpt}</p>
                <button className="text-indigo-600 font-medium hover:underline">Read more →</button>
              </article>
            ))}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold mb-4">About</h3>
              <p className="text-gray-600 text-sm">A blog about web development, design, and the latest in tech.</p>
            </div>
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold mb-4">Categories</h3>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <span key={cat} className="px-3 py-1 bg-gray-100 hover:bg-indigo-100 hover:text-indigo-600 rounded-full text-sm cursor-pointer transition">{cat}</span>
                ))}
              </div>
            </div>
            <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl p-6 text-white">
              <h3 className="font-bold mb-2">Newsletter</h3>
              <p className="text-white/80 text-sm mb-4">Get the latest posts delivered to your inbox.</p>
              <input type="email" placeholder="your@email.com" className="w-full px-4 py-2 rounded-lg text-gray-900 mb-2" />
              <button className="w-full py-2 bg-white text-indigo-600 rounded-lg font-medium hover:bg-gray-100 transition">Subscribe</button>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}`,
  },
  {
    id: "portfolio",
    name: "Portfolio",
    description: "Personal portfolio with projects showcase",
    icon: Globe,
    category: "Personal",
    language: "react",
    code: `import React from 'react';

export default function App() {
  const projects = [
    { id: 1, title: 'E-Commerce App', desc: 'Full-stack shopping platform', tech: ['React', 'Node.js', 'MongoDB'], emoji: '🛒' },
    { id: 2, title: 'Weather Dashboard', desc: 'Real-time weather tracking', tech: ['Vue', 'API', 'Charts'], emoji: '🌤️' },
    { id: 3, title: 'Task Manager', desc: 'Productivity application', tech: ['React', 'Firebase'], emoji: '📋' },
    { id: 4, title: 'AI Chat Bot', desc: 'Conversational AI assistant', tech: ['Python', 'OpenAI'], emoji: '🤖' },
  ];

  const skills = ['React', 'TypeScript', 'Node.js', 'Python', 'PostgreSQL', 'AWS'];

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Hero */}
      <header className="container mx-auto px-6 py-20">
        <div className="max-w-3xl">
          <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-8 flex items-center justify-center text-4xl shadow-lg shadow-purple-500/30">
            👨‍💻
          </div>
          <h1 className="text-5xl font-bold mb-4">Hi, I'm Alex</h1>
          <p className="text-xl text-gray-400 mb-6">Full-stack developer passionate about creating beautiful, functional web experiences that make a difference.</p>
          <div className="flex gap-4">
            <button className="px-6 py-3 bg-purple-600 rounded-lg hover:bg-purple-700 transition font-medium">Contact Me</button>
            <button className="px-6 py-3 border border-gray-700 rounded-lg hover:border-purple-500 hover:text-purple-400 transition">View Resume</button>
          </div>
        </div>
      </header>

      {/* Skills */}
      <section className="border-y border-gray-800 py-12">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap items-center justify-center gap-4">
            {skills.map((skill) => (
              <span key={skill} className="px-4 py-2 bg-gray-800 rounded-full text-sm hover:bg-purple-600 transition cursor-default">{skill}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Projects */}
      <section className="container mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold mb-12 text-center">Featured Projects</h2>
        <div className="grid md:grid-cols-2 gap-6">
          {projects.map((project) => (
            <div key={project.id} className="bg-gray-800 rounded-2xl p-6 hover:bg-gray-750 transition group border border-gray-700 hover:border-purple-500">
              <div className="text-5xl mb-4">{project.emoji}</div>
              <h3 className="font-bold text-xl mb-2 group-hover:text-purple-400 transition">{project.title}</h3>
              <p className="text-gray-400 mb-4">{project.desc}</p>
              <div className="flex flex-wrap gap-2">
                {project.tech.map((t) => (
                  <span key={t} className="text-xs px-2 py-1 bg-gray-700 rounded">{t}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="container mx-auto px-6 text-center text-gray-500">
          <p>© 2026 Alex Developer. Built with React.</p>
        </div>
      </footer>
    </div>
  );
}`,
  },
  {
    id: "game-ui",
    name: "Game UI",
    description: "Gaming interface with stats and inventory",
    icon: Gamepad2,
    category: "Entertainment",
    language: "react",
    code: `import React from 'react';

export default function App() {
  const stats = [
    { label: 'Health', value: 85, color: 'bg-red-500', emoji: '❤️' },
    { label: 'Mana', value: 60, color: 'bg-blue-500', emoji: '💧' },
    { label: 'XP', value: 75, color: 'bg-yellow-500', emoji: '⭐' },
    { label: 'Stamina', value: 90, color: 'bg-green-500', emoji: '⚡' },
  ];

  const inventory = ['🗡️', '🛡️', '🧪', '🔮', '📜', '🗝️', '💍', '🍒'];

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Header */}
      <header className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-full flex items-center justify-center text-2xl shadow-lg shadow-orange-500/30">⚔️</div>
          <div>
            <h1 className="font-bold text-xl">Dragon Warrior</h1>
            <p className="text-sm text-gray-400">Level 42 • Legendary</p>
          </div>
        </div>
        <div className="flex gap-3">
          <div className="bg-gray-800 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-700 transition cursor-pointer">
            <span>💰</span>
            <span className="font-bold">12,450</span>
          </div>
          <div className="bg-gray-800 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-700 transition cursor-pointer">
            <span>💎</span>
            <span className="font-bold">89</span>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-gray-800 rounded-xl p-4 hover:bg-gray-750 transition">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-400">{stat.emoji} {stat.label}</span>
              <span className="font-bold">{stat.value}%</span>
            </div>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <div className={\`h-full \${stat.color} rounded-full transition-all duration-500\`} style={{ width: \`\${stat.value}%\` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Inventory */}
      <div className="bg-gray-800 rounded-xl p-6">
        <h2 className="font-bold text-lg mb-4 flex items-center gap-2">🎒 Inventory <span className="text-sm text-gray-400">({inventory.length}/12)</span></h2>
        <div className="grid grid-cols-6 gap-3">
          {inventory.map((item, i) => (
            <div key={i} className="aspect-square bg-gray-700 rounded-lg flex items-center justify-center text-2xl hover:bg-gray-600 hover:scale-105 cursor-pointer transition">
              {item}
            </div>
          ))}
          {[...Array(4)].map((_, i) => (
            <div key={\`empty-\${i}\`} className="aspect-square bg-gray-700/50 rounded-lg border-2 border-dashed border-gray-600" />
          ))}
        </div>
      </div>

      {/* Action Bar */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800/90 backdrop-blur rounded-full px-6 py-3 flex gap-4">
        {['⚔️', '🛡️', '🧪', '🔮', '📜'].map((item, i) => (
          <button key={i} className="w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center text-xl hover:bg-gray-600 transition">
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}`,
  },
  {
    id: "calculator",
    name: "Calculator",
    description: "Functional calculator with modern design",
    icon: Calculator,
    category: "Utility",
    language: "react",
    code: `import React, { useState } from 'react';

export default function App() {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');

  const buttons = [
    'C', '±', '%', '÷',
    '7', '8', '9', '×',
    '4', '5', '6', '-',
    '1', '2', '3', '+',
    '0', '.', '='
  ];

  const handleClick = (btn) => {
    if (btn === 'C') {
      setDisplay('0');
      setEquation('');
    } else if (btn === '=') {
      try {
        const result = eval(equation.replace('×', '*').replace('÷', '/'));
        setDisplay(String(result));
        setEquation('');
      } catch {
        setDisplay('Error');
      }
    } else if (['+', '-', '×', '÷'].includes(btn)) {
      setEquation(equation + display + btn);
      setDisplay('0');
    } else if (btn === '±') {
      setDisplay(String(parseFloat(display) * -1));
    } else if (btn === '%') {
      setDisplay(String(parseFloat(display) / 100));
    } else {
      setDisplay(display === '0' ? btn : display + btn);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-80 bg-gray-800 rounded-3xl p-6 shadow-2xl">
        {/* Display */}
        <div className="bg-gray-900 rounded-2xl p-4 mb-4">
          <p className="text-right text-gray-400 text-sm h-6">{equation}</p>
          <p className="text-right text-white text-4xl font-light">{display}</p>
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-4 gap-3">
          {buttons.map((btn) => (
            <button
              key={btn}
              onClick={() => handleClick(btn)}
              className={\`
                \${btn === '0' ? 'col-span-2' : ''}
                \${['÷', '×', '-', '+', '='].includes(btn) ? 'bg-orange-500 hover:bg-orange-600' : ''}
                \${['C', '±', '%'].includes(btn) ? 'bg-gray-600 hover:bg-gray-500' : ''}
                \${!['÷', '×', '-', '+', '=', 'C', '±', '%'].includes(btn) ? 'bg-gray-700 hover:bg-gray-600' : ''}
                text-white text-xl font-medium py-4 rounded-full transition active:scale-95
              \`}
            >
              {btn}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}`,
  },
  {
    id: "gallery",
    name: "Image Gallery",
    description: "Responsive image gallery with lightbox",
    icon: Image,
    category: "Content",
    language: "react",
    code: `import React, { useState } from 'react';

export default function App() {
  const [selected, setSelected] = useState(null);
  
  const images = [
    { emoji: '🏔️', title: 'Mountains', color: 'from-blue-500 to-cyan-500' },
    { emoji: '🌊', title: 'Ocean', color: 'from-cyan-500 to-blue-600' },
    { emoji: '🌅', title: 'Sunset', color: 'from-orange-500 to-pink-500' },
    { emoji: '🌆', title: 'City', color: 'from-gray-600 to-gray-800' },
    { emoji: '🏝️', title: 'Beach', color: 'from-yellow-400 to-cyan-400' },
    { emoji: '🌸', title: 'Spring', color: 'from-pink-400 to-purple-500' },
    { emoji: '🍂', title: 'Autumn', color: 'from-orange-400 to-red-500' },
    { emoji: '❄️', title: 'Winter', color: 'from-blue-200 to-blue-400' },
  ];

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <header className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-2">📸 Photo Gallery</h1>
        <p className="text-gray-600">Click any image to view full size</p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-6xl mx-auto">
        {images.map((img, i) => (
          <div
            key={i}
            onClick={() => setSelected(img)}
            className={\`bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer group \${i === 0 ? 'md:col-span-2 md:row-span-2' : ''}\`}
          >
            <div className={\`bg-gradient-to-br \${img.color} flex items-center justify-center group-hover:scale-105 transition-transform duration-300 \${i === 0 ? 'h-full min-h-[300px]' : 'aspect-square'}\`}>
              <span className={\`\${i === 0 ? 'text-8xl' : 'text-5xl'} drop-shadow-lg\`}>{img.emoji}</span>
            </div>
            <div className="p-3 text-center">
              <span className="text-sm font-medium text-gray-700">{img.title}</span>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center transform animate-in zoom-in-95 duration-200">
            <div className={\`bg-gradient-to-br \${selected.color} rounded-xl h-64 flex items-center justify-center mb-4\`}>
              <span className="text-9xl drop-shadow-lg">{selected.emoji}</span>
            </div>
            <h2 className="text-2xl font-bold mb-4">{selected.title}</h2>
            <button onClick={() => setSelected(null)} className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}`,
  },
  {
    id: "music-player",
    name: "Music Player",
    description: "Modern music player interface",
    icon: Music,
    category: "Entertainment",
    language: "react",
    code: `import React, { useState } from 'react';

export default function App() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(0);
  const [volume, setVolume] = useState(66);
  const [progress, setProgress] = useState(33);
  
  const tracks = [
    { title: 'Midnight Dreams', artist: 'The Cosmic Band', duration: '3:45', color: 'from-pink-500 to-violet-600' },
    { title: 'Ocean Waves', artist: 'Ambient Sounds', duration: '4:20', color: 'from-cyan-500 to-blue-600' },
    { title: 'City Lights', artist: 'Urban Beats', duration: '3:15', color: 'from-orange-500 to-red-500' },
  ];
  
  const track = tracks[currentTrack];

  const nextTrack = () => setCurrentTrack((currentTrack + 1) % tracks.length);
  const prevTrack = () => setCurrentTrack((currentTrack - 1 + tracks.length) % tracks.length);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-gray-900 to-black flex items-center justify-center p-4">
      <div className="w-96 bg-gray-900/80 backdrop-blur-xl rounded-3xl p-8 shadow-2xl">
        {/* Album Art */}
        <div className={\`w-64 h-64 mx-auto bg-gradient-to-br \${track.color} rounded-2xl mb-8 flex items-center justify-center shadow-2xl transform transition-transform \${isPlaying ? 'animate-pulse' : ''}\`}>
          <span className="text-8xl">🎵</span>
        </div>
        
        {/* Track Info */}
        <div className="text-center mb-6">
          <h2 className="text-white text-xl font-bold">{track.title}</h2>
          <p className="text-gray-400">{track.artist}</p>
        </div>
        
        {/* Progress Bar */}
        <div className="mb-6">
          <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden cursor-pointer" onClick={(e) => setProgress((e.nativeEvent.offsetX / e.currentTarget.offsetWidth) * 100)}>
            <div className="h-full bg-gradient-to-r from-pink-500 to-violet-500 rounded-full transition-all" style={{ width: progress + '%' }} />
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>{Math.floor(progress * 0.0345)}:{String(Math.floor((progress * 2.07) % 60)).padStart(2, '0')}</span>
            <span>{track.duration}</span>
          </div>
        </div>
        
        {/* Controls */}
        <div className="flex items-center justify-center gap-6">
          <button onClick={prevTrack} className="text-gray-400 hover:text-white transition text-2xl hover:scale-110">⏮️</button>
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-3xl hover:scale-105 transition shadow-lg"
          >
            {isPlaying ? '⏸️' : '▶️'}
          </button>
          <button onClick={nextTrack} className="text-gray-400 hover:text-white transition text-2xl hover:scale-110">⏭️</button>
        </div>
        
        {/* Volume */}
        <div className="flex items-center justify-center gap-3 mt-6">
          <span className="text-gray-500">🔈</span>
          <div className="w-32 h-1.5 bg-gray-700 rounded-full overflow-hidden cursor-pointer" onClick={(e) => setVolume((e.nativeEvent.offsetX / e.currentTarget.offsetWidth) * 100)}>
            <div className="h-full bg-white rounded-full transition-all" style={{ width: volume + '%' }} />
          </div>
          <span className="text-gray-500">🔊</span>
        </div>
        
        {/* Track List */}
        <div className="mt-8 space-y-2">
          {tracks.map((t, i) => (
            <div 
              key={i}
              onClick={() => setCurrentTrack(i)}
              className={\`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition \${i === currentTrack ? 'bg-white/10' : 'hover:bg-white/5'}\`}
            >
              <div className={\`w-10 h-10 bg-gradient-to-br \${t.color} rounded-lg flex items-center justify-center text-lg\`}>🎵</div>
              <div className="flex-1">
                <div className="text-white text-sm font-medium">{t.title}</div>
                <div className="text-gray-500 text-xs">{t.artist}</div>
              </div>
              <span className="text-gray-500 text-xs">{t.duration}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}`,
  },
  {
    id: "html-basic",
    name: "HTML/CSS Basic",
    description: "Simple HTML and CSS template",
    icon: FileCode,
    category: "Basic",
    language: "html",
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Website</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; line-height: 1.6; }
    header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 4rem 2rem; text-align: center; }
    h1 { font-size: 3rem; margin-bottom: 1rem; }
    p { font-size: 1.2rem; opacity: 0.9; }
    .container { max-width: 1200px; margin: 0 auto; padding: 2rem; }
    .features { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem; margin-top: 3rem; }
    .feature { background: white; padding: 2rem; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    .feature h3 { color: #667eea; margin-bottom: 0.5rem; }
  </style>
</head>
<body>
  <header>
    <h1>Welcome to My Website</h1>
    <p>Building amazing things with HTML and CSS</p>
  </header>
  <div class="container">
    <div class="features">
      <div class="feature">
        <h3>Fast</h3>
        <p>Lightning fast performance with optimized code.</p>
      </div>
      <div class="feature">
        <h3>Responsive</h3>
        <p>Works perfectly on all devices and screen sizes.</p>
      </div>
      <div class="feature">
        <h3>Modern</h3>
        <p>Built with the latest web technologies.</p>
      </div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "javascript-app",
    name: "Vanilla JavaScript",
    description: "Interactive app with vanilla JS",
    icon: FileCode,
    category: "Basic",
    language: "javascript",
    code: `// Simple Todo App with Vanilla JavaScript

const todos = [];

function addTodo(text) {
  todos.push({ id: Date.now(), text, completed: false });
  render();
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) todo.completed = !todo.completed;
  render();
}

function deleteTodo(id) {
  const index = todos.findIndex(t => t.id === id);
  if (index > -1) todos.splice(index, 1);
  render();
}

function render() {
  console.log('=== Todo List ===');
  todos.forEach(todo => {
    const status = todo.completed ? '✓' : '○';
    console.log(\`\${status} \${todo.text}\`);
  });
  console.log('');
}

// Usage example
addTodo('Learn JavaScript');
addTodo('Build a project');
addTodo('Deploy to production');

toggleTodo(todos[0].id);

console.log('Todo app initialized!');`,
  },
  {
    id: "python-script",
    name: "Python Script",
    description: "Python script template with common patterns",
    icon: FileCode,
    category: "Basic",
    language: "python",
    code: `#!/usr/bin/env python3
"""
A simple Python script template
"""

import json
from datetime import datetime


class TaskManager:
    """Simple task management class"""
    
    def __init__(self):
        self.tasks = []
    
    def add_task(self, title: str, priority: int = 1) -> dict:
        """Add a new task"""
        task = {
            "id": len(self.tasks) + 1,
            "title": title,
            "priority": priority,
            "completed": False,
            "created_at": datetime.now().isoformat()
        }
        self.tasks.append(task)
        return task
    
    def complete_task(self, task_id: int) -> bool:
        """Mark a task as completed"""
        for task in self.tasks:
            if task["id"] == task_id:
                task["completed"] = True
                return True
        return False
    
    def get_pending_tasks(self) -> list:
        """Get all pending tasks sorted by priority"""
        pending = [t for t in self.tasks if not t["completed"]]
        return sorted(pending, key=lambda x: x["priority"], reverse=True)
    
    def to_json(self) -> str:
        """Export tasks to JSON"""
        return json.dumps(self.tasks, indent=2)


def main():
    """Main function"""
    manager = TaskManager()
    
    # Add some tasks
    manager.add_task("Learn Python", priority=3)
    manager.add_task("Build a project", priority=2)
    manager.add_task("Write documentation", priority=1)
    
    # Complete a task
    manager.complete_task(1)
    
    # Show pending tasks
    print("Pending Tasks:")
    for task in manager.get_pending_tasks():
        print(f"  [{task['priority']}] {task['title']}")


if __name__ == "__main__":
    main()`,
  },
];

export const TEMPLATE_CATEGORIES = [
  { id: "all", name: "All Templates" },
  { id: "Basic", name: "Basic" },
  { id: "Marketing", name: "Marketing" },
  { id: "Application", name: "Applications" },
  { id: "Commerce", name: "E-Commerce" },
  { id: "Content", name: "Content" },
  { id: "Personal", name: "Personal" },
  { id: "Entertainment", name: "Entertainment" },
  { id: "Utility", name: "Utility" },
];

export const LANGUAGES = [
  { id: "react", name: "React (JSX/TSX)", icon: "⚛️", extensions: [".jsx", ".tsx"] },
  { id: "vue", name: "Vue.js", icon: "💚", extensions: [".vue"] },
  { id: "html", name: "HTML/CSS", icon: "🌐", extensions: [".html", ".css"] },
  { id: "javascript", name: "JavaScript", icon: "📜", extensions: [".js"] },
  { id: "typescript", name: "TypeScript", icon: "📘", extensions: [".ts"] },
  { id: "python", name: "Python", icon: "🐍", extensions: [".py"] },
];

export const LANGUAGE_BOILERPLATES: { [key: string]: string } = {
  react: `import React from 'react';

export default function App() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold">Welcome to React!</h1>
      <p className="text-muted-foreground mt-2">Start building your project here.</p>
    </div>
  );
}`,
  vue: `<template>
  <div class="p-8">
    <h1 class="text-3xl font-bold">Welcome to Vue.js!</h1>
    <p class="text-muted-foreground mt-2">Start building your project here.</p>
  </div>
</template>

<script setup lang="ts">
// Your Vue component code here
</script>

<style scoped>
/* Your styles here */
</style>`,
  html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Project</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background-color: #f5f5f5;
      padding: 2rem;
    }
    
    h1 {
      color: #333;
      margin-bottom: 1rem;
    }
    
    p {
      color: #666;
    }
  </style>
</head>
<body>
  <h1>Welcome to HTML!</h1>
  <p>Start building your project here.</p>
</body>
</html>`,
  javascript: `// Welcome to JavaScript!

function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet('World'));

// Start building your project here
export { greet };`,
  typescript: `// Welcome to TypeScript!

interface User {
  name: string;
  email: string;
  age?: number;
}

function greet(user: User): string {
  return \`Hello, \${user.name}!\`;
}

const user: User = {
  name: 'John Doe',
  email: 'john@example.com'
};

console.log(greet(user));

// Start building your project here
export { greet, User };`,
  python: `# Welcome to Python!

def greet(name):
    """Greet someone by name."""
    return f"Hello, {name}!"

def main():
    print(greet("World"))
    # Start building your project here

if __name__ == "__main__":
    main()`,
};
