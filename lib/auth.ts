import { supabase } from './supabase';
import { v4 as uuidv4 } from 'uuid';

export async function generateCodename(): Promise<string> {
  // Generate a random 6-character alphanumeric codename
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let codename = '';
  for (let i = 0; i < 6; i++) {
    codename += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return codename;
}

export async function signUp(codename: string, password: string) {
  try {
    // Generate a unique email based on codename
    const uniqueEmail = `${codename.toLowerCase()}@example.com`;
    
    const { data, error } = await supabase.auth.signUp({
      email: uniqueEmail,
      password: password,
      options: {
        data: {
          codename: codename,
        },
      },
    });

    if (error) {
      return { error: error.message };
    }

    return { user: data.user, error: null };
  } catch (err) {
    return { error: String(err) };
  }
}

export async function signIn(codename: string, password: string) {
  try {
    // List all users to find one with matching codename
    // Since we can't query auth users by metadata directly, we'll need to handle this differently
    // For now, we'll use the codename directly as part of the email
    const uniqueEmail = `${codename.toLowerCase()}@example.com`;
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email: uniqueEmail,
      password: password,
    });

    if (error) {
      return { error: error.message };
    }

    return { user: data.user, session: data.session, error: null };
  } catch (err) {
    return { error: String(err) };
  }
}

export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  } catch (err) {
    return { error: String(err) };
  }
}

export async function getCurrentUser() {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      return { user: null, error: error.message };
    }
    return { user: data.user, error: null };
  } catch (err) {
    return { user: null, error: String(err) };
  }
}
