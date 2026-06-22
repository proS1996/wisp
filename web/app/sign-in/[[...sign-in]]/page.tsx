import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
      <SignIn
        appearance={{
          variables: {
            colorPrimary: "#22c55e",
            colorBackground: "#111118",
            colorText: "#e2e8f0",
            colorInputBackground: "#1e1e2e",
            colorInputText: "#e2e8f0",
          },
        }}
      />
    </div>
  );
}
