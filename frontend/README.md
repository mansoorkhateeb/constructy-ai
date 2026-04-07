# 🔄 Circular Intelligence Platform for Construction Waste

A modern, mobile-first web application for construction waste management using AI-powered recommendations. Built for hackathon demo purposes.

![Tech Stack](https://img.shields.io/badge/Next.js-14-black)
![React](https://img.shields.io/badge/React-18-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Tailwind](https://img.shields.io/badge/Tailwind-3.4-cyan)

## 🚀 Quick Start (Windows)

### Option 1: Run setup script
```batch
setup.bat
npm run dev
```

### Option 2: Manual setup
```batch
:: Create directories
mkdir src\app\dashboard
mkdir src\app\analysis  
mkdir src\app\routes
mkdir src\components\ui
mkdir src\components\providers
mkdir src\lib

:: Move files to correct locations
move src-app-globals.css src\app\globals.css
move src-app-layout.tsx src\app\layout.tsx
move src-app-page.tsx src\app\page.tsx
move src-app-dashboard-page.tsx src\app\dashboard\page.tsx
move src-app-analysis-page.tsx src\app\analysis\page.tsx
move src-app-routes-page.tsx src\app\routes\page.tsx
move src-components-ui-button.tsx src\components\ui\button.tsx
move src-components-ui-card.tsx src\components\ui\card.tsx
move src-components-ui-badge.tsx src\components\ui\badge.tsx
move src-components-ui-progress.tsx src\components\ui\progress.tsx
move src-components-ui-select.tsx src\components\ui\select.tsx
move src-components-ui-theme-toggle.tsx src\components\ui\theme-toggle.tsx
move src-components-providers-theme-provider.tsx src\components\providers\theme-provider.tsx
move src-lib-utils.ts src\lib\utils.ts

:: Install and run
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000)

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔬 **Material Fingerprint** | AI-powered analysis of waste composition, purity, and contamination |
| 🧠 **AI Decision Engine** | Smart recommendations for reuse, recycling, or disposal |
| 💰 **Cost Optimization** | Maximize value recovery with intelligent facility routing |
| 🗺️ **Recycler Map** | Find local facilities with efficiency ratings and comparisons |
| 🌙 **Dark Mode** | Beautiful dark theme by default with light mode toggle |
| 📱 **Mobile First** | Responsive design with bottom navigation on mobile |

## 📱 Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page with hero, features, and CTA |
| `/dashboard` | Upload waste images or manual entry |
| `/analysis` | Material fingerprint and AI recommendations |
| `/routes` | Recycler facilities list with sorting/filtering |

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **UI**: React 18 + TypeScript
- **Styling**: Tailwind CSS
- **Components**: Custom components inspired by ShadCN UI
- **Animations**: Framer Motion
- **Icons**: Lucide React

## 📁 Final Structure

```
src/
├── app/
│   ├── globals.css          # Global styles + CSS variables
│   ├── layout.tsx           # Root layout with theme
│   ├── page.tsx             # Landing page
│   ├── dashboard/
│   │   └── page.tsx         # Upload & preview
│   ├── analysis/
│   │   └── page.tsx         # AI analysis results
│   └── routes/
│       └── page.tsx         # Facility finder
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── progress.tsx
│   │   ├── select.tsx
│   │   └── theme-toggle.tsx
│   └── providers/
│       └── theme-provider.tsx
└── lib/
    └── utils.ts             # Utility functions
```

## 🎨 Design System

- **Colors**: Green/eco-friendly palette with CSS variables
- **Radius**: 2xl rounded corners
- **Shadows**: Soft shadows for depth
- **Typography**: Inter font, clean hierarchy
- **Animations**: Smooth Framer Motion transitions

## 📝 Notes

- All data is mocked (no backend required)
- AI detection simulation with loading states
- State management via React hooks
- Dark mode enabled by default

## 🏆 Hackathon Project

Built for **Technotsav** hackathon demonstrating circular economy concepts for construction waste management.
