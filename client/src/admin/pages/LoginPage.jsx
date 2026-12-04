import PublicChrome from "@/components/PublicChrome";
import { useFavicon } from "@/hooks/useFavicon";
import { SignIn } from "@clerk/react";

const LoginPage = () => {
  useFavicon();

  return (
    <PublicChrome>
      <div className="min-h-screen pt-24 pb-16 px-4 flex items-center justify-center">
        <SignIn
          routing="path"
          path="/admin/login"
          forceRedirectUrl="/admin"
          appearance={{
            variables: {
              colorPrimary: "#ffffff",
              colorBackground: "#111827",
              colorText: "#ffffff",
              colorTextSecondary: "#9ca3af",
              colorInputBackground: "#1f2937",
              colorInputText: "#ffffff",
              colorTextOnPrimaryBackground: "#000000",
            },
            elements: {
              footerAction: { display: "none" },
              card: {
                backgroundColor: "rgba(31, 41, 55, 0.5)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                boxShadow: "none",
              },
            },
          }}
        />
      </div>
    </PublicChrome>
  );
};

export default LoginPage;
