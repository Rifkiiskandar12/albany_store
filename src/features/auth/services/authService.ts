import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';

export interface SignInResult {
  user: User | null;
  session: Session | null;
}

export async function signIn(email: string, password: string): Promise<SignInResult> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }

  return {
    user: data.user,
    session: data.session,
  };
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }
  return data.session;
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
) {
  return supabase.auth.onAuthStateChange(callback);
}

export async function resetPasswordForEmail(email: string, redirectTo: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) {
    throw error;
  }
}

export async function updatePassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    throw error;
  }
}

export async function resendVerificationEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
  });
  if (error) {
    throw error;
  }
}

export interface SignUpOwnerParams {
  email: string;
  password: string;
  fullName: string;
  storeName: string;
  emailRedirectTo: string;
}

export async function signUpOwner(params: SignUpOwnerParams): Promise<SignInResult> {
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      emailRedirectTo: params.emailRedirectTo,
      data: {
        full_name: params.fullName.trim(),
        pending_store_name: params.storeName.trim(),
      },
    },
  });

  if (error) {
    throw error;
  }

  return {
    user: data.user,
    session: data.session,
  };
}

export async function createStoreWithOwner(storeName: string): Promise<void> {
  const { error } = await supabase.rpc('create_store_with_owner', {
    p_store_name: storeName.trim(),
  });

  if (error) {
    throw error;
  }
}
