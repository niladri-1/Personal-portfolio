import { useAdminApi } from "@/admin/lib/adminApi";
import { Button, FullSpinner } from "@/admin/components/ui";
import PublicChrome from "@/components/PublicChrome";
import { useAuth, useClerk } from "@clerk/react";
import { ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";

const RequireAdmin = () => {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const api = useAdminApi();
  const apiRef = useRef(api);
  apiRef.current = api;
  const [state, setState] = useState({ status: "checking" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return undefined;
    let active = true;
    setState({ status: "checking" });
    apiRef
      .current("/me")
      .then(() => active && setState({ status: "ok" }))
      .catch((err) => {
        if (!active) return;
        const denied = err.status === 401 || err.status === 403;
        setState({ status: denied ? "denied" : "error", message: err.message });
      });
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, attempt]);

  if (!isLoaded) return <FullSpinner />;
  if (!isSignedIn) return <Navigate to="/admin/login" replace />;
  if (state.status === "checking")
    return <FullSpinner label="Verifying access..." />;

  if (state.status !== "ok") {
    const denied = state.status === "denied";
    return (
      <PublicChrome>
        <div className="min-h-screen pt-24 pb-16 flex items-center justify-center px-4">
          <div className="max-w-md text-center bg-gray-800/50 backdrop-blur-sm border border-white/10 rounded-xl p-8">
            <ShieldAlert className="w-10 h-10 mx-auto mb-4 text-red-300" />
            <h1 className="text-xl font-semibold mb-2">
              {denied ? "Access denied" : "Unable to verify access"}
            </h1>
            <p className="text-sm text-gray-400 mb-6">
              {denied
                ? "This account is not authorised to use the admin dashboard."
                : state.message}
            </p>
            <div className="flex justify-center gap-3">
              {!denied && (
                <Button onClick={() => setAttempt((a) => a + 1)}>Retry</Button>
              )}
              <Button
                variant="primary"
                onClick={() => signOut({ redirectUrl: "/admin/login" })}
              >
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </PublicChrome>
    );
  }

  return <Outlet />;
};

export default RequireAdmin;
