# BBW Manager

A comprehensive wrestling show management application built with React, Vite, and Supabase. This application allows you to manage rosters, events, matches, storylines, and more, replacing legacy systems with a modern, high-performance interface.

## 🚀 Quick Start

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/)

### 2. Installation
Clone the repository and install dependencies:
```bash
npm install
```

### 3. Environment Setup
Create a `.env.local` file in the root directory and add your Supabase credentials:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Development
Start the development server:
```bash
npm run dev
```
The app will be available at `http://localhost:3000`.

## 🏗️ Building for Production
To create an optimized production build:
```bash
npm run build
```
The output will be in the `dist/` folder.

## 🌐 Deployment

### Vercel / Netlify (Recommended)
1. Push this code to GitHub/GitLab.
2. Connect your repository to Vercel or Netlify.
3. Set the build command to `npm run build` and the output directory to `dist`.
4. Add your environment variables in the hosting provider's dashboard.

### Manual Hosting
Upload the contents of the `dist/` folder to your web server's public directory.

## 🛠️ Tech Stack
- **Frontend:** React 19, Tailwind CSS
- **Build Tool:** Vite
- **Backend/Database:** Supabase
- **AI Integration:** Google Gemini API
- **Icons:** Lucide React
- **PDF Export:** jsPDF, html2canvas
