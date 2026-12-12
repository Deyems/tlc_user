import Link from "next/link";

// This file is IDENTICAL in the registration and orientation repositories.

export function SiteFooter() {
  return (
    <footer className="border-t border-stone-200/80 py-6 text-center text-xs text-stone-500">
      © 2026 The Kingdom Projects (TKP) · Touching Lives at Christmas ·{" "}
      <Link href="/privacy" className="font-medium text-pine-700 underline decoration-pine-300 underline-offset-2">
        Privacy notice
      </Link>
    </footer>
  );
}
