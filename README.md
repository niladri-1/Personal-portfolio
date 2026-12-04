<div align="center">

# 🚀 Dynamic Portfolio CMS

### A portfolio you **edit from a dashboard**, not from code.

<br/>

![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Clerk](https://img.shields.io/badge/Clerk_Auth-6C47FF?style=for-the-badge&logo=clerk&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-C21325?style=for-the-badge&logo=jest&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

<br/>

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-niladri1.vercel.app-black?style=for-the-badge)](https://niladri1.vercel.app)
[![Stars](https://img.shields.io/github/stars/niladri-1/Personal-portfolio?style=for-the-badge&logo=github&color=yellow)](https://github.com/niladri-1/Personal-portfolio/stargazers)

</div>

---

## ⚡ This is **NOT** a normal static portfolio

Most portfolios are **hard-coded**. Want to change one word? Open the code, edit, redeploy.

This one is **different**.

> ### 🔐 Log in. ✏️ Click. 💾 Save. **Done.**
> **No code. No redeploy. Changes go live instantly.**

It is a **real-world, dynamic, user-friendly portfolio** with its own **private admin dashboard**.

---

## 🤔 What is it?

A full-stack portfolio website + a **content management system (CMS)** built into it.

- 🌍 **Visitors** see a fast, dark, animated portfolio.
- 🛠️ **The owner** logs in and controls **everything** from a simple dashboard.

---

## 💡 Why was it built?

- ❌ Static portfolios are **boring to maintain**.
- ❌ Every small edit needs **code knowledge**.
- ❌ Most templates are **all look, no real backend**.

✅ So this one is built like a **real product**: database, secure login, file uploads, analytics, tests.

---

## 🌟 Why it is good for **everyone**

**👀 For visitors**
- ⚡ Fast, smooth and mobile friendly
- 📄 PDFs (CV, certificates) open right in the browser
- 💬 Easy contact form with real email checking

**🧑‍💼 For the owner (non-coders too!)**
- ✏️ Edit text, images, projects, skills, links, PDFs, dates
- 🙈 **Hide any page** you don't need (Experience, Skills, Projects...)
- 🖼️ Change **logo, brand name and browser icon** in one place
- 📬 Read messages, see visitor analytics

**👩‍💻 For developers**
- 🧱 Clean code, easy to extend
- 🧪 **400+ automated tests**
- 🔒 Security built in (not an afterthought)

---

## ✨ Features

- 🎛️ **Admin dashboard**: Navbar, Home, About, Education, Experience, Skills, Projects, Certificates, Contact, Messages, Analytics, Media, Settings
- 🔐 **Secure login** with Clerk. Only **your** account can enter
- ☁️ **Image & PDF uploads** straight to Cloudinary
- 🔎 **Searchable dropdowns** (timezone, icons) and **dd/mm/yyyy** date boxes
- 🌐 **Social links**: GitHub, LinkedIn, Facebook, Instagram, YouTube, X and more
- 📊 **Visitor analytics** (private, admin only)
- 🧠 **SEO controls** for every page
- 🎨 **3D animated background**, smooth animations
- 🛡️ Rate limiting, input checks, audit log, strict CORS

---

## 🧰 Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, React Router, SWR
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB Atlas
- **Login:** Clerk
- **Files:** Cloudinary
- **Hosting:** Vercel
- **Testing:** Jest, Supertest, Vitest, Testing Library

---

## 🔑 Get your API keys (free, about 10 minutes)

You need **3 free accounts**. Copy the keys into the files in the next step.

### 1️⃣ MongoDB Atlas → `MONGODB_URI`
1. Go to **[mongodb.com/atlas](https://www.mongodb.com/atlas)** and create a **free cluster**.
2. **Database Access** → add a user (save the username and password).
3. **Network Access** → add your IP. (Use `0.0.0.0/0` if you deploy on Vercel.)
4. **Connect → Drivers** → copy the link. Replace `<password>` with your password and add `/portfolio` before the `?`.

### 2️⃣ Clerk → login keys
1. Go to **[clerk.com](https://clerk.com)** → create an application → turn on **Email** sign-in.
2. **API Keys** → copy the **Publishable key** (`pk_...`) and the **Secret key** (`sk_...`).
3. **Users → Create user** → add **your own email**. Open the user and copy the **User ID** (`user_...`). This is `ADMIN_CLERK_USER_ID`.
4. 🔒 **Configure → Restrictions** → turn **sign-ups off** (or allowlist only your email). Turn on **MFA** too.

### 3️⃣ Cloudinary → `CLOUDINARY_*`
1. Go to **[cloudinary.com](https://cloudinary.com)** → create a free account.
2. On the **Dashboard**, copy **Cloud name**, **API Key**, **API Secret**.
3. **Settings → Security** → turn on **"PDF and ZIP files delivery"** so PDFs can open.

---

## 🖥️ Run it locally

**You need:** [Node.js](https://nodejs.org) **20.9 or newer** and [Git](https://git-scm.com).

**1. Download**
```bash
git clone https://github.com/niladri-1/Personal-portfolio.git
cd Personal-portfolio
```

**2. Server setup**
```bash
cd server
npm install
cp .env.example .env
```
Open `server/.env` and fill it in:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.mongodb.net/portfolio
FRONTEND_URL=http://localhost:5173
CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
ADMIN_CLERK_USER_ID=user_xxx
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```
Start it:
```bash
npm run dev
```

**3. Client setup** (open a **new terminal**)
```bash
cd client
npm install
cp .env.example .env
```
Open `client/.env` and fill it in:
```env
VITE_API_URL=http://localhost:5000
VITE_TRACKER_API_URL=http://localhost:5000/api/v1
VITE_CLERK_PUBLISHABLE_KEY=pk_test_xxx
VITE_SITE_URL=http://localhost:5173
```
Start it:
```bash
npm run dev
```

**4. Open it**
- 🌐 Website → **http://localhost:5173**
- 🔐 Admin login → **http://localhost:5173/admin/login** (or click **Admin Login** in the footer)

> 📝 Your site starts **empty**. Log in and add your content from the dashboard.

### ✅ Run the tests
```bash
cd server && npm test     # API, security, uploads, validation
cd client && npm test     # UI, forms, dates, dropdowns
```

---

## ☁️ Deploy on Vercel

Create **two** Vercel projects from the same repo.

- **Client** → Root Directory `client` · Framework **Vite** · Build `npm run build` · Output `dist`
- **Server** → Root Directory `server` · Framework **Other** · Node.js **20.x or newer**

Add the same environment variables you used locally.
Set `VITE_API_URL` to your **server URL** and `FRONTEND_URL` to your **client URL** (no trailing `/`).
In Clerk, switch to your **production keys** and add your client domain.

---

## 🗂️ Project structure

```
Personal-portfolio/
├── client/                # React + Vite website and admin dashboard
│   └── src/
│       ├── pages/         # public pages
│       ├── admin/         # private admin dashboard
│       └── components/    # shared UI
└── server/                # Express API
    ├── src/
    │   ├── models/        # MongoDB schemas
    │   ├── controllers/   # business logic
    │   ├── routes/        # public and admin routes
    │   └── middleware/    # auth, security, errors
    └── tests/             # API tests
```

---

## 👨‍💻 Owner

### **Niladri Chatterjee**
Full Stack Developer · Kolkata, India 🇮🇳

[![Email](https://img.shields.io/badge/Email-code.niladri@gmail.com-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:code.niladri@gmail.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-niladri1-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://linkedin.com/in/niladri1)
[![GitHub](https://img.shields.io/badge/GitHub-niladri--1-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/niladri-1)
[![Portfolio](https://img.shields.io/badge/Portfolio-niladri1.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://niladri1.vercel.app)

---

<div align="center">

## 🙏 Thank you for visiting!

### Made with ❤️ by **Niladri Chatterjee**

**If you like this project, please give it a ⭐**
**It really helps and keeps me motivated!**

[![Star this repo](https://img.shields.io/badge/⭐_Star_this_repo-yellow?style=for-the-badge)](https://github.com/niladri-1/Personal-portfolio)

</div>
