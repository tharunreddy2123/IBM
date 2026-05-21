# 🚀 OpenShift Monitoring Dashboard

A modern, real-time monitoring dashboard for OpenShift clusters built with React, TypeScript, and Vite. Features AI-powered cluster insights, real-time metrics, and comprehensive resource monitoring.

## ✨ Features

- **📊 Real-time Dashboard** - Live cluster metrics and health monitoring
- **🤖 AI Assistant** - OpenAI-powered cluster insights and recommendations
- **📦 Resource Monitoring** - Pods, Deployments, Nodes, and Namespaces
- **📝 Log Viewer** - Real-time pod log streaming
- **🔔 Alerts & Events** - Cluster event monitoring
- **🎨 Modern UI** - Beautiful, responsive interface with dark mode
- **🔒 Secure** - All OpenShift API calls proxied through Supabase Edge Functions

## 🏗️ Architecture

```
Frontend (React + Vite)
    ↓ HTTPS
Supabase Edge Functions
    ├── openshift-proxy → OpenShift API
    └── ai-assistant → OpenAI API
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- OpenShift cluster access
- Supabase account
- OpenAI API key (for AI Assistant)

### Local Development

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

4. **Set up Supabase secrets**
   ```bash
   npx supabase login
   npx supabase link --project-ref your-project-ref
   npx supabase secrets set OPENSHIFT_API_URL=https://api.your-cluster.com:6443
   npx supabase secrets set OPENSHIFT_TOKEN=sha256~your-token
   npx supabase secrets set OPENAI_API_KEY=sk-your-key
   ```

5. **Deploy Edge Functions**
   ```bash
   npx supabase functions deploy openshift-proxy
   npx supabase functions deploy ai-assistant
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

7. **Open browser**
   ```
   http://localhost:5173
   ```

## 📦 Deployment

### Deploy to Vercel (Recommended)

**Quick Deploy:**
1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import your repository
4. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy!

**Detailed Instructions:**
- See [QUICK_DEPLOY.md](./QUICK_DEPLOY.md) for step-by-step guide
- See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for comprehensive documentation

### Other Deployment Options

- **Netlify** - Similar to Vercel
- **Docker** - Self-hosted deployment
- **GitHub Pages** - Static hosting

## 🔧 Configuration

### Environment Variables

**Frontend (Vercel/Netlify):**
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

**Backend (Supabase Secrets):**
```bash
OPENSHIFT_API_URL=https://api.your-cluster.com:6443
OPENSHIFT_TOKEN=sha256~your-token
OPENAI_API_KEY=sk-your-key
```

### Getting OpenShift Token

```bash
# Login to your cluster
oc login https://api.your-cluster.com:6443

# Get token
oc whoami -t
```

## 📚 Documentation

- [Setup Guide](./SETUP_GUIDE.md) - Initial setup and configuration
- [Quick Deploy](./QUICK_DEPLOY.md) - Fast deployment to Vercel
- [Deployment Guide](./DEPLOYMENT_GUIDE.md) - Comprehensive deployment docs
- [Token Refresh Guide](./TOKEN_REFRESH_GUIDE.md) - Managing OpenShift tokens
- [Problem Solved](./PROBLEM_SOLVED.md) - Troubleshooting common issues

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS
- **UI Components:** Lucide React, Framer Motion
- **Charts:** Recharts
- **Backend:** Supabase Edge Functions (Deno)
- **APIs:** OpenShift REST API, OpenAI API

## 📁 Project Structure

```
project/
├── src/
│   ├── components/     # React components
│   ├── pages/          # Page components
│   ├── lib/            # API clients and utilities
│   └── context/        # React context providers
├── supabase/
│   └── functions/      # Edge Functions
│       ├── openshift-proxy/
│       └── ai-assistant/
├── vercel.json         # Vercel configuration
└── vite.config.ts      # Vite configuration
```

## 🔒 Security

- ✅ Sensitive credentials stored in Supabase secrets
- ✅ OpenShift API never directly exposed to frontend
- ✅ All requests proxied through Edge Functions
- ✅ Environment variables properly scoped
- ✅ `.env` file excluded from version control

## 🐛 Troubleshooting

### Authentication Errors

```bash
# Get fresh token
oc whoami -t

# Update Supabase secret
npx supabase secrets set OPENSHIFT_TOKEN=new-token
npx supabase functions deploy openshift-proxy
```

### Build Errors

```bash
# Test locally
npm run build
npm run typecheck
npm run lint
```

### Connection Issues

```bash
# Check Edge Function logs
npx supabase functions logs openshift-proxy
npx supabase functions logs ai-assistant
```

## 📊 Features Overview

### Dashboard
- Cluster health status
- Resource utilization metrics
- Namespace, Pod, and Node counts
- Real-time updates

### Pods
- List all pods across namespaces
- Pod status and health indicators
- Resource usage metrics
- Quick actions (logs, describe)

### Deployments
- Deployment status monitoring
- Replica counts and availability
- Update strategies
- Rollout history

### Nodes
- Node health and capacity
- Resource allocation
- System information
- Taints and labels

### Logs
- Real-time log streaming
- Multi-pod log aggregation
- Search and filter
- Auto-scroll and timestamps

### AI Assistant
- Natural language queries
- Cluster health analysis
- Troubleshooting recommendations
- Best practices suggestions

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- OpenShift for the powerful container platform
- Supabase for serverless backend infrastructure
- OpenAI for AI capabilities
- Vercel for seamless deployment

## 📞 Support

For issues and questions:
1. Check the documentation files
2. Review Vercel deployment logs
3. Check Supabase Edge Function logs
4. Verify OpenShift token validity

---

**Built with ❤️ for OpenShift monitoring**