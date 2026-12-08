"use client";

import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

export function Nav() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-[1248px] items-center justify-between px-4 sm:px-6">
      <Logo />
      <nav className="flex items-center gap-2">
        <Link href="/docs" className={buttonVariants({ variant: "ghost" })}>
          Docs
        </Link>
        <Show when="signed-out">
          <SignInButton mode="modal">
            <button type="button" className={buttonVariants({ variant: "ghost" })}>
              Sign in
            </button>
          </SignInButton>
          <SignUpButton mode="modal" forceRedirectUrl="/app">
            <button type="button" className={buttonVariants()}>
              Start free
            </button>
          </SignUpButton>
        </Show>
        <Show when="signed-in">
          <Link href="/app" className={buttonVariants()}>
            Open app
          </Link>
        </Show>
      </nav>
    </header>
  );
}
