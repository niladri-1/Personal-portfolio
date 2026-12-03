import {
  Background3D,
  ErrorBoundary,
  Footer,
  Loading,
  Navbar,
} from "@/components/index";
import { useHiddenPages } from "@/hooks/useContent";
import { useFavicon } from "@/hooks/useFavicon";
import { useSEO } from "@/hooks/useSEO";
import { useVisitorTracking } from "@/hooks/useVisitorTracking";
import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

const Home = lazy(() => import("./pages/Home"));
const About = lazy(() => import("./pages/About"));
const Education = lazy(() => import("./pages/Education"));
const Experience = lazy(() => import("./pages/Experience"));
const Skills = lazy(() => import("./pages/Skills"));
const Projects = lazy(() => import("./pages/Projects"));
const Certificates = lazy(() => import("./pages/Certificates"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const AdminApp = lazy(() => import("./admin/AdminApp"));

function PublicLayout() {
  useSEO();
  useFavicon();
  useVisitorTracking();
  const hiddenPages = useHiddenPages();
  const page = (path, element) => (hiddenPages.includes(path) ? <NotFound /> : element);

  return (
    <div className="min-h-screen flex flex-col">
      <ErrorBoundary fallback={null}>
        <Background3D />
      </ErrorBoundary>
      <Navbar />
      <main className="flex-grow">
        <ErrorBoundary>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={page("/about", <About />)} />
              <Route path="/education" element={page("/education", <Education />)} />
              <Route path="/experience" element={page("/experience", <Experience />)} />
              <Route path="/skills" element={page("/skills", <Skills />)} />
              <Route path="/projects" element={page("/projects", <Projects />)} />
              <Route path="/certificates" element={page("/certificates", <Certificates />)} />
              <Route path="/contact" element={page("/contact", <Contact />)} />
              <Route
                path="/analytics"
                element={<Navigate to="/admin/analytics" replace />}
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <ErrorBoundary>
              <Suspense fallback={<Loading />}>
                <AdminApp />
              </Suspense>
            </ErrorBoundary>
          }
        />
        <Route path="*" element={<PublicLayout />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
