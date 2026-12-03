<div align="center">

# 🚀 Niladri Chatterjee — Portfolio

[![Live](https://img.shields.io/badge/Live-niladri1.vercel.app-black?style=for-the-badge&logo=vercel)](https://niladri1.vercel.app)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)](https://mongodb.com)

A full-stack personal portfolio with a **React + Vite** frontend, **Node.js + Express** backend, real-time visitor tracking, and a contact form — all backed by **MongoDB Atlas**.

</div>

---

## ✨ Features

- 🎨 &nbsp;Dark UI with 3D WebGL background (OGL)
- 📊 &nbsp;Real-time visitor tracking — browser, OS, device, pages visited
- 💬 &nbsp;Contact form with spam filtering, rate limiting & validation
- 🔍 &nbsp;`Ctrl+K` smart search across all pages
- 📈 &nbsp;Live GitHub repo count via SWR
- 🤖 &nbsp;Full SEO — sitemap, OG tags, JSON-LD, PWA manifest
- 🔐 &nbsp;Admin API key protected endpoints

---

## 🗂️ Project Structure

```
Personal-portfolio/
├── client/          # React + Vite frontend
└── server/          # Express + MongoDB backend
```

---

## ⚙️ Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)

---

### 1. Clone the repo

```bash
git clone https://github.com/niladri-1/Personal-portfolio.git
cd Personal-portfolio
```

---

### 2. Backend Setup

```bash
cd server
npm install
cp .env.example .env   # fill in your values
npm run dev
```

#### `server/.env`

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/portfolio
FRONTEND_URL=http://localhost:5173
CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
ADMIN_CLERK_USER_ID=user_xxx
ADMIN_EMAIL=
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

---

### 3. Frontend Setup

```bash
cd client
npm install
cp .env.example .env   # fill in your values
npm run dev
```

#### `client/.env`

```env
VITE_API_URL=http://localhost:5000
VITE_TRACKER_API_URL=http://localhost:5000/api/v1
VITE_CLERK_PUBLISHABLE_KEY=pk_test_xxx
VITE_SITE_URL=https://your-domain.example
```

---

## 🌐 API Endpoints

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/contact` | — | Submit contact form |
| `POST` | `/api/v1/visitors/track` | — | Track page visit |
| `POST` | `/api/v1/visitors/heartbeat` | — | Keep session alive |
| `GET` | `/api/v1/profile`, `/projects`, `/certificates`, `/skills`, `/experience`, `/education`, `/seo` | — | Public portfolio content |
| `*` | `/api/v1/admin/*` | Clerk admin | Admin dashboard API (content, media, messages, analytics, settings) |
| `GET` | `/api/v1/health` | — | Server health check |

**Admin routes** require a Clerk session token from the authorised admin account:
```
Authorization: Bearer <clerk_session_token>
```

---

## 🚀 Deployment

> Deploy **server first**, then client.

**Project 1 — Server**

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Framework | Other |
| Build Command | `npm install` |
| Output Directory | *(leave blank)* |

```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/portfolio
FRONTEND_URL=https://your-client-domain.example
CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
ADMIN_CLERK_USER_ID=user_xxx
ADMIN_EMAIL=
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

**Project 2 — Client**

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Framework | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

```env
VITE_API_URL=http://localhost:5000
VITE_TRACKER_API_URL=http://localhost:5000/api/v1
```

---

## 📞 Contact

[![Email](https://img.shields.io/badge/Email-code.niladri%40gmail.com-red?style=flat-square&logo=gmail)](mailto:code.niladri@gmail.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-niladri1-blue?style=flat-square&logo=linkedin)](https://linkedin.com/in/niladri1)
[![GitHub](https://img.shields.io/badge/GitHub-niladri--1-black?style=flat-square&logo=github)](https://github.com/niladri-1)

---

<div align="center">
  <sub>Built with ❤️ by Niladri Chatterjee</sub>
</div>


## Admin dashboard

Sign in at `/admin/login` (also linked as "Admin Login" in the site footer). Sidebar pages:
Dashboard, Navbar, Home, About, Education, Experience, Skills, Projects, Certificates, Contact,
Messages, Analytics, Media and Settings.

- **Navbar** controls the brand name, logo and which pages are hidden (hidden pages disappear from the navbar, footer and search, and their URLs show the 404 page).
- **Home / About / Contact** each edit their own part of the profile; saving one never overwrites the others.

### PDF delivery

PDFs are served through `GET /api/v1/files/:id`, which streams them inline from Cloudinary. This keeps
PDFs working even when Cloudinary blocks public PDF delivery. If PDFs still fail to open, enable
*Settings > Security > "PDF and ZIP files delivery"* in your Cloudinary console.

## Testing

```bash
# server (uses an in-memory MongoDB; or set TEST_MONGODB_URI to any MongoDB-compatible server)
cd server && npm install && npm test

# client
cd client && npm install && npm test
```

The test suites cover authentication, authorisation, CRUD, validation, mass-assignment and NoSQL-injection
attempts, media signing/registration/deletion (Cloudinary is mocked), PDF streaming, rate limits, CORS,
error handling, date and timezone formatting (run them with `TZ=Asia/Kolkata npm test` etc.) and the UI.

### Social links, favicon and GitHub username

- Contact page in the admin has GitHub, LinkedIn, Facebook, Instagram, YouTube, X/Twitter and any number of extra links. Every filled-in link appears with an icon on the Contact page and in the footer.
- The GitHub username used for the repository count on Home is read from the GitHub link. There is no GitHub environment variable any more.
- The logo uploaded in **Navbar** also becomes the browser tab icon (favicon). It is applied by the site after it loads; search engines and link previews still see the default icon from `client/public`.
