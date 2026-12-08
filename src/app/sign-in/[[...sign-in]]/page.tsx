import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { Logo } from "@/components/logo";

export default function SignInPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4">
      <Logo />
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  );
}
