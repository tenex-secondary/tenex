# Tenex Creator Hub

A modern, developer-first code platform for building applications with real code. Create projects, write reusable components, and preview results instantly.

## ✨ Features

- **Real Code Editor** - Monaco Editor with full syntax highlighting and IntelliSense
- **Live Preview** - Instant preview with React/HTML rendering support
- **Component Library** - Save and reuse components across projects
- **Project Templates** - Quick start with pre-built templates
- **Team Collaboration** - Share projects and invite collaborators
- **Usage Tracking** - Monitor projects, components, and storage
- **Subscription Plans** - Free, Pro, and Team tiers with PayPal integration

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, shadcn/ui
- **Editor**: Monaco Editor
- **Backend**: Supabase (Auth, Database, Edge Functions)
- **Payments**: PayPal Subscriptions
- **State**: React Query, React Context

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm/bun
- Supabase account
- PayPal Developer account (for subscriptions)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd tenex-creator-hub
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   bun install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   
   Required variables:
   - `VITE_SUPABASE_URL` - Your Supabase project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY` - Your Supabase anon/public key

4. **Set up Supabase**
   
   Run the migrations in `supabase/migrations/` to set up your database schema.

5. **Start the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:8080](http://localhost:8080) to view the app.

## 📁 Project Structure

```
src/
├── components/          # React components
│   ├── ide/            # Editor-related components
│   ├── landing/        # Landing page sections
│   ├── project/        # Project management
│   └── ui/             # shadcn/ui components
├── data/               # Static data (templates, snippets)
├── hooks/              # Custom React hooks
├── integrations/       # Third-party integrations
│   └── supabase/       # Supabase client & types
├── lib/                # Utility functions
├── pages/              # Page components
└── App.tsx             # Main app component

supabase/
├── functions/          # Edge Functions
│   ├── paypal-create-subscription/
│   └── paypal-webhook/
└── migrations/         # Database migrations
```

## 🔧 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

## 💳 Subscription Plans

| Feature | Free | Pro ($12/mo) | Team ($29/mo) |
|---------|------|--------------|---------------|
| Projects | 3 | 25 | Unlimited |
| Components | 10 | 100 | Unlimited |
| Storage | 50MB | 5GB | 50GB |
| Team Collaboration | ❌ | ✅ | ✅ |
| Priority Support | ❌ | ✅ | ✅ |

## 🔐 Supabase Setup

### Database Tables

The app uses the following tables:
- `profiles` - User profiles
- `projects` - User projects
- `pages` - Project pages/files
- `components` - Saved components
- `subscriptions` - User subscriptions
- `usage` - Usage tracking
- `project_collaborators` - Team members
- `project_invites` - Pending invitations
- `user_roles` - Admin roles

### Edge Functions

Configure these secrets in your Supabase dashboard:
- `PAYPAL_CLIENT_ID`
- `PAYPAL_SECRET`
- `PAYPAL_MODE` (sandbox or live)
- `PAYPAL_PRO_PLAN_ID`
- `PAYPAL_TEAM_PLAN_ID`

## 🚢 Deployment

### Vercel / Netlify

1. Connect your repository
2. Set environment variables
3. Deploy!

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) for the beautiful UI components
- [Monaco Editor](https://microsoft.github.io/monaco-editor/) for the code editor
- [Supabase](https://supabase.com/) for the backend infrastructure
- [Tailwind CSS](https://tailwindcss.com/) for styling
