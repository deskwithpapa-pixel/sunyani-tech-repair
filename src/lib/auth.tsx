import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { roleCan, type AdminRole, type Permission } from "@/lib/permissions";

type AuthValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** true for any staff-level role (super_admin, admin, staff) */
  isAdmin: boolean;
  role: AdminRole | null;
  can: (p: Permission) => boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue>({
  user: null,
  session: null,
  loading: true,
  isAdmin: false,
  role: null,
  can: () => false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id ?? null;
  const [role, setRole] = useState<AdminRole | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setIsAdmin(false);
      setRole(null);
      return;
    }
    let active = true;
    setRoleLoading(true);
    supabase.rpc("my_admin_role").then(({ data }) => {
      if (!active) return;
      const r = (data as AdminRole | null) ?? null;
      setRole(r);
      setIsAdmin(Boolean(r));
      setRoleLoading(false);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading: loading || roleLoading,
      isAdmin,
      role,
      can: (p: Permission) => roleCan(role, p),
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, loading, roleLoading, isAdmin, role],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
