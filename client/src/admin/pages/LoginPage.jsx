import { SignIn } from "@clerk/react";

const LoginPage = () => (
  <div className="min-h-screen flex items-center justify-center px-4 py-12">
    <SignIn
      routing="path"
      path="/admin/login"
      forceRedirectUrl="/admin"
      appearance={{
        variables: {
          colorPrimary: "#ffffff",
          colorBackground: "#0b0b0b",
          colorText: "#ffffff",
          colorTextSecondary: "#9ca3af",
          colorInputBackground: "#1f2937",
          colorInputText: "#ffffff",
          colorTextOnPrimaryBackground: "#000000",
        },
        elements: { footerAction: { display: "none" } },
      }}
    />
  </div>
);

export default LoginPage;
