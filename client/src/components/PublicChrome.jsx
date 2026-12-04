import { Background3D, ErrorBoundary, Footer, Navbar } from "@/components/index";

const PublicChrome = ({ children }) => (
  <div className="min-h-screen flex flex-col">
    <ErrorBoundary fallback={null}>
      <Background3D />
    </ErrorBoundary>
    <Navbar />
    <main className="flex-grow">{children}</main>
    <Footer />
  </div>
);

export default PublicChrome;
