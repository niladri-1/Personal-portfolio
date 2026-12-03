import { ToastProvider } from "@/admin/components/Toast";
import { UserButton, useClerk } from "@clerk/react";
import {
  Award,
  BarChart2,
  Briefcase,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  Home,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelTop,
  Phone,
  Settings,
  User,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/navbar", label: "Navbar", icon: PanelTop },
  { to: "/admin/home", label: "Home", icon: Home },
  { to: "/admin/about", label: "About", icon: User },
  { to: "/admin/education", label: "Education", icon: GraduationCap },
  { to: "/admin/experience", label: "Experience", icon: Briefcase },
  { to: "/admin/skills", label: "Skills", icon: Wrench },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban },
  { to: "/admin/certificates", label: "Certificates", icon: Award },
  { to: "/admin/contact", label: "Contact", icon: Phone },
  { to: "/admin/messages", label: "Messages", icon: Mail },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart2 },
  { to: "/admin/media", label: "Media", icon: Images },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
    isActive ? "bg-white/10 text-white" : "text-gray-400 hover:text-white hover:bg-white/5"
  }`;

const AdminLayout = () => {
  const [open, setOpen] = useState(false);
  const { signOut } = useClerk();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <ToastProvider>
      <div className="min-h-screen flex">
        {open && (
          <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-black border-r border-white/10 flex flex-col transition-transform lg:translate-x-0 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
            <span className="text-lg font-bold gradient-text">Admin</span>
            <button className="lg:hidden text-gray-400" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Admin">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkCls}>
                <Icon className="w-4 h-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="p-3 border-t border-white/10 space-y-1">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5"
            >
              <ExternalLink className="w-4 h-4" /> View site
            </a>
            <button
              onClick={() => signOut({ redirectUrl: "/admin/login" })}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5"
            >
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        </aside>

        <div className="flex-1 lg:pl-64 min-w-0">
          <header className="sticky top-0 z-20 h-16 flex items-center justify-between px-4 sm:px-6 bg-black/70 backdrop-blur-xl border-b border-white/10">
            <button className="lg:hidden text-gray-300" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="w-6 h-6" />
            </button>
            <div className="ml-auto">
              <UserButton />
            </div>
          </header>
          <main className="p-4 sm:p-6 max-w-6xl mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
};

export default AdminLayout;
