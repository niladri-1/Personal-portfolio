import ResourcePage from "@/admin/components/ResourcePage";
import SingletonForm from "@/admin/components/SingletonForm";
import { RESOURCES, SINGLETONS } from "@/admin/config/resources";
import { ClerkProvider } from "@clerk/react";
import { useEffect } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import AnalyticsPage from "./pages/AnalyticsPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import MediaPage from "./pages/MediaPage";
import MessagesPage from "./pages/MessagesPage";
import SkillsPage from "./pages/SkillsPage";
import RequireAdmin from "./RequireAdmin";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const AdminApp = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Admin";
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex, nofollow");
  }, []);

  if (!PUBLISHABLE_KEY) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400 px-4 text-center">
        Admin is not configured: VITE_CLERK_PUBLISHABLE_KEY is missing.
      </div>
    );
  }

  return (
    <ClerkProvider
      publishableKey={PUBLISHABLE_KEY}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/admin/login"
      afterSignOutUrl="/admin/login"
    >
      <Routes>
        <Route path="login/*" element={<LoginPage />} />
        <Route element={<RequireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="navbar" element={<SingletonForm key="navbar" config={SINGLETONS.navbar} />} />
            <Route path="home" element={<SingletonForm key="home" config={SINGLETONS.home} />} />
            <Route path="about" element={<SingletonForm key="about" config={SINGLETONS.about} />} />
            <Route path="contact" element={<SingletonForm key="contact" config={SINGLETONS.contact} />} />
            <Route path="profile" element={<Navigate to="/admin/home" replace />} />
            <Route path="projects" element={<ResourcePage key="projects" config={RESOURCES.projects} />} />
            <Route path="certificates" element={<ResourcePage key="certificates" config={RESOURCES.certificates} />} />
            <Route path="skills" element={<SkillsPage />} />
            <Route path="experience" element={<ResourcePage key="experience" config={RESOURCES.experience} />} />
            <Route path="education" element={<ResourcePage key="education" config={RESOURCES.education} />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="media" element={<MediaPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="settings" element={<SingletonForm key="settings" config={SINGLETONS.settings} />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>
      </Routes>
    </ClerkProvider>
  );
};

export default AdminApp;
