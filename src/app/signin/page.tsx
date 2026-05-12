import { signIn } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold text-gray-900">Admin Sign In</h1>
        <p className="mb-6 text-sm text-gray-500">
          Access is restricted to authorized administrators.
        </p>
        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/admin/calendars" });
          }}
        >
          <Button type="submit" className="w-full">
            Continue with Google
          </Button>
        </form>
      </div>
    </main>
  );
}
