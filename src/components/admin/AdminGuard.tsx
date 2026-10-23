import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import type { Permission } from "@/lib/permissions";

/**
 * Defence-in-depth guard for admin sections.
 *
 * The `/admin` layout already blocks signed-out and non-staff users and the
 * database enforces ownership through RLS. This guard covers direct navigation
 * to a specific section (e.g. a staff member opening /admin/products) so the
 * UI shows a clear fallback instead of a half-rendered page whose writes would
 * be rejected by the database.
 */
export function AdminGuard({
  permission,
  title,
  children,
}: {
  permission?: Permission;
  title: string;
  children: ReactNode;
}) {
  const { user, loading, isAdmin, role, can } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin" aria-label="Checking access" />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl font-bold">Staff sign in required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with an account that has staff access to open {title}.
        </p>
        <Button asChild className="mt-6">
          <Link to="/login">Sign in</Link>
        </Button>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl font-bold">No admin access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your account ({user.email}) doesn't have staff access, so {title} is unavailable.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/">Back to home</Link>
        </Button>
      </section>
    );
  }

  if (permission && !can(permission)) {
    return (
      <section className="mx-auto max-w-xl px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-2xl font-bold">Section not available</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {role === "staff" ? "Staff" : "Your"} accounts can't open {title}. Ask a store admin if
          you need access.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/admin">Back to dashboard</Link>
        </Button>
      </section>
    );
  }

  return <>{children}</>;
}
