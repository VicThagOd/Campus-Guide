import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { User } from '@supabase/supabase-js';
import { hasSupabaseEnv } from '../lib/env';
import { isVerifiedEmailDomain } from '../utils/emailPolicy';

const ALLOWED_APP_ORIGINS = new Set([
  'https://campusguide.ng',
  'https://www.campusguide.ng',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

interface Profile {
  id: string;
  username: string;
  name: string;
  phone?: string | null;
  course: string;
  email: string;
  email_opt_in: boolean;
  user_type: string;
  last_login_at: string | null;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: SignupData) => Promise<{ requiresEmailConfirmation: boolean }>;
  resendConfirmationEmail: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<void>;
}

interface SignupData {
  name: string;
  phone: string;
  username: string;
  email: string;
  password: string;
  course: string;
  email_opt_in: boolean;
  user_type: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error fetching profile:', error);
      return;
    }
    setProfile(data);

    try {
      const pendingRef = localStorage.getItem('cg_referral_code');
      if (pendingRef && data?.username?.toLowerCase() !== pendingRef.toLowerCase()) {
        const { error: refErr } = await supabase.rpc('register_referral_by_code', {
          p_ref: pendingRef,
        });
        if (!refErr) {
          localStorage.removeItem('cg_referral_code');
        }
      }
    } catch {
      // ignore referral sync errors
    }
  };

  useEffect(() => {
    if (!hasSupabaseEnv) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) setLoading(false);
    }, 1500);

    supabase.auth
      .getSession()
      .then((result: any) => {
        settled = true;
        window.clearTimeout(timeoutId);
        const { data: { session } } = result || { data: { session: null } };
        setUser(session?.user ?? null);
        if (session?.user) fetchProfile(session.user.id);
        setLoading(false);
      })
      .catch(() => {
        settled = true;
        window.clearTimeout(timeoutId);
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event: any, session: any) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          fetchProfile(session.user.id);
        } else {
          setProfile(null);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  // Single-device active session enforcement: check on window focus
  useEffect(() => {
    if (!hasSupabaseEnv || !user) return;

    const verifySingleDevice = async () => {
      try {
        const localToken = localStorage.getItem("cg_device_session_id");
        if (!localToken) return;
        const { data } = await supabase.auth.getUser();
        const remoteToken = data?.user?.user_metadata?.active_session_id;
        if (remoteToken && remoteToken !== localToken) {
          localStorage.removeItem("cg_device_session_id");
          await supabase.auth.signOut({ scope: "local" });
          setUser(null);
          setProfile(null);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const onFocus = () => {
      verifySingleDevice();
    };
    window.addEventListener("focus", onFocus);
    verifySingleDevice();

    return () => window.removeEventListener("focus", onFocus);
  }, [user?.id]);

  const login = async (email: string, password: string) => {
    if (!hasSupabaseEnv) throw new Error("Supabase environment variables are missing.");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);

    try {
      const deviceToken =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem("cg_device_session_id", deviceToken);
      await supabase.auth.updateUser({ data: { active_session_id: deviceToken } });
      await supabase.auth.signOut({ scope: "others" });
    } catch {
      // Do not block login if session revocation fails
    }
  };

  const signup = async (data: SignupData) => {
    if (!hasSupabaseEnv) throw new Error("Supabase environment variables are missing.");
    const emailCheck = isVerifiedEmailDomain(data.email);
    if (!emailCheck.valid) {
      throw new Error(emailCheck.error || "Please use a verified email provider.");
    }
    const safeOrigin = ALLOWED_APP_ORIGINS.has(window.location.origin)
      ? window.location.origin
      : 'https://campusguide.ng';
    let adminSlug: string | null = null;
    try {
      adminSlug = localStorage.getItem('cg_admin');
    } catch {}

    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: `${safeOrigin}/login`,
        data: {
          name: data.name,
          phone: data.phone,
          username: data.username,
          course: data.course,
          email_opt_in: data.email_opt_in,
          user_type: data.user_type,
          ...(adminSlug ? { admin_slug: adminSlug } : {}),
        },
      },
    });
    if (error) throw new Error(error.message);
    if (
      authData.user &&
      Array.isArray(authData.user.identities) &&
      authData.user.identities.length === 0
    ) {
      throw new Error("An account already exists with this email address. Please log in or reset your password.");
    }
    if (data.email_opt_in) {
      await supabase.from('newsletter_subscribers').insert({ email: data.email }).select();
    }
    return { requiresEmailConfirmation: !authData.session };
  };

  const resendConfirmationEmail = async (email: string) => {
    if (!hasSupabaseEnv) throw new Error("Supabase environment variables are missing.");
    const safeOrigin = ALLOWED_APP_ORIGINS.has(window.location.origin)
      ? window.location.origin
      : 'https://campusguide.ng';
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${safeOrigin}/login`,
      },
    });
    if (error) throw new Error(error.message);
  };

  const logout = async () => {
    try {
      localStorage.removeItem("cg_device_session_id");
    } catch {}
    if (!hasSupabaseEnv) {
      setProfile(null);
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    setProfile(null);
  };

  const resetPasswordForEmail = async (email: string) => {
    if (!hasSupabaseEnv) throw new Error("Supabase environment variables are missing.");
    const safeOrigin = ALLOWED_APP_ORIGINS.has(window.location.origin)
      ? window.location.origin
      : 'https://campusguide.ng';
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${safeOrigin}/reset-password`,
    });
    if (error) throw new Error(error.message);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, signup, resendConfirmationEmail, logout, resetPasswordForEmail }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
