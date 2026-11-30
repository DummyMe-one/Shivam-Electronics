import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';
import { usersApi, type UserProfile } from '../services/usersApi';
import type { Permission, Role } from '../lib/permissions';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  profileError: string | null;
  permissions: Permission[];
  role: Role | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (name: string, email: string, password: string) => Promise<{ error?: string; emailConfirmationRequired?: boolean }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  refreshProfile: () => Promise<void>;
  isConfigured: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const configured = isSupabaseConfigured();
  const profileRequestId = useRef(0);

  const loadProfile = async (userId: string) => {
    const requestId = ++profileRequestId.current;
    setProfile(null);
    setProfileError(null);
    const result = await usersApi.getCurrentUserProfile();
    if (requestId !== profileRequestId.current) return;
    if (result.success && result.data) {
      setProfile(result.data);
    } else {
      setProfileError(result.error ?? `Unable to load the profile for ${userId}.`);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user.id);
    }
  };

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    let active = true;
    const initializeSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!active) return;
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) await loadProfile(session.user.id);
      } catch (error) {
        if (active) {
          setProfileError(error instanceof Error ? error.message : 'Unable to restore the current session.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void initializeSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      profileRequestId.current += 1;
      setProfile(null);
      setProfileError(null);
      if (session?.user) {
        window.setTimeout(() => { void loadProfile(session.user.id); }, 0);
      }
    });

    return () => {
      active = false;
      profileRequestId.current += 1;
      subscription.unsubscribe();
    };
  }, [configured]);

  const signIn = async (email: string, password: string) => {
    if (!configured) return { error: 'Supabase not configured' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  };

  const signUp = async (name: string, email: string, password: string) => {
    if (!configured) return { error: 'Supabase not configured' };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}${window.location.pathname}#/account`,
      },
    });
    if (error) return { error: error.message };
    return { emailConfirmationRequired: !data.session };
  };

  const signInWithGoogle = async () => {
    if (!configured) return { error: 'Supabase not configured' };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${window.location.pathname}#/account` },
    });
    return error ? { error: error.message } : {};
  };

  const signOut = async () => {
    if (!configured) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setProfile(null);
  };

  const hasPermission = (permission: Permission): boolean => {
    return profile?.permissions.includes(permission) ?? false;
  };

  const hasAnyPermission = (permissions: Permission[]): boolean => {
    return permissions.some(p => profile?.permissions.includes(p) ?? false);
  };

  const value: AuthContextType = {
    user,
    session,
    profile,
    profileError,
    permissions: profile?.permissions ?? [],
    role: profile?.role ?? null,
    loading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    hasPermission,
    hasAnyPermission,
    refreshProfile,
    isConfigured: configured,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
