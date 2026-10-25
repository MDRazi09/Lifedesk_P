/**
 * LifeDesk - Authentication Service
 * Interacts with Supabase Auth (Sign Up, Sign In, Sign Out, Session Persistence)
 * Aligned with database schema: profiles (id, full_name, created_at, updated_at)
 */
import { supabase, isConfigured } from '../config/supabase.js';

let currentUser = null;
let currentProfile = null;
const authListeners = [];

/**
 * Register a listener for auth state changes
 */
export function onAuthChange(callback) {
  authListeners.push(callback);
}

function notifyAuthListeners(user, profile) {
  authListeners.forEach(cb => {
    try {
      cb(user, profile);
    } catch (err) {
      console.error('Error in auth listener:', err);
    }
  });
}

/**
 * Get currently authenticated user
 */
export function getCurrentUser() {
  return currentUser;
}

/**
 * Get user profile data (name, email, etc.)
 */
export function getCurrentProfile() {
  return currentProfile;
}

/**
 * Initialize Auth & restore session on page load
 */
export async function initAuth() {
  if (!isConfigured || !supabase) {
    return { user: null, profile: null };
  }

  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;

    if (session?.user) {
      currentUser = session.user;
      currentProfile = await fetchProfile(currentUser);
      notifyAuthListeners(currentUser, currentProfile);
    }

    // Subscribe to ongoing auth state changes
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        currentUser = session.user;
        currentProfile = await fetchProfile(currentUser);
      } else {
        currentUser = null;
        currentProfile = null;
      }
      notifyAuthListeners(currentUser, currentProfile);
    });

    return { user: currentUser, profile: currentProfile };
  } catch (err) {
    console.error('Error restoring session:', err);
    return { user: null, profile: null };
  }
}

/**
 * Fetch profile data from user_metadata or profiles table
 */
async function fetchProfile(user) {
  if (!user) return null;

  const defaultProfile = {
    id: user.id,
    email: user.email,
    fullName: user.user_metadata?.full_name || user.email.split('@')[0],
    created_at: user.created_at
  };

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (!error && data) {
      return {
        ...defaultProfile,
        id: data.id,
        fullName: data.full_name || defaultProfile.fullName,
        created_at: data.created_at || defaultProfile.created_at
      };
    }
  } catch (e) {
    // fallback gracefully to auth metadata
  }

  return defaultProfile;
}

/**
 * Sign up a new user with full name, email, and password
 */
export async function signUp(fullName, email, password) {
  if (!isConfigured || !supabase) {
    throw new Error('Supabase is not configured yet. Please check .env.local.');
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName
      }
    }
  });

  if (error) {
    throw error;
  }

  if (data?.user) {
    currentUser = data.user;
    currentProfile = await fetchProfile(currentUser);
    notifyAuthListeners(currentUser, currentProfile);
  }

  return data;
}

/**
 * Sign in existing user with email and password
 */
export async function signIn(email, password) {
  if (!isConfigured || !supabase) {
    throw new Error('Supabase is not configured yet. Please check .env.local.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    throw error;
  }

  currentUser = data.user;
  currentProfile = await fetchProfile(currentUser);
  notifyAuthListeners(currentUser, currentProfile);

  return data;
}

/**
 * Sign out current user
 */
export async function signOut() {
  if (!isConfigured || !supabase) {
    currentUser = null;
    currentProfile = null;
    notifyAuthListeners(null, null);
    return;
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error('Supabase signOut error:', error);
  }

  currentUser = null;
  currentProfile = null;
  notifyAuthListeners(null, null);
}
