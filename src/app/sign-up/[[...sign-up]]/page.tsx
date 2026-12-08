import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { Logo } from "@/components/logo";

export default function SignUpPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4">
      <Logo />
      <Suspense>
        <SignUp />
      </Suspense>
    </main>
  );
}
