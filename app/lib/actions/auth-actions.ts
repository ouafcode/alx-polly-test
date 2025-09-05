'use server';

import { createClient } from '@/lib/supabase/server';
import { LoginFormData, RegisterFormData } from '../types';
import { validateAndSanitizeFormData, checkRateLimit } from '@/lib/validation';
import { config } from '@/lib/config';

export async function login(data: LoginFormData) {
  try {
    // Rate limiting check
    const clientIP = 'unknown'; // In production, get real IP from headers
    if (!checkRateLimit(`login:${clientIP}:${data.email}`, 5, 15 * 60 * 1000)) {
      return { error: 'Too many login attempts. Please try again in 15 minutes.' };
    }

    // Validate and sanitize input
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('password', data.password);
    
    const validatedData = validateAndSanitizeFormData(formData);

    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email: validatedData.email,
      password: validatedData.password,
    });

    if (error) {
      // Sanitize error messages for production
      if (config.app.isProduction) {
        return { error: 'Invalid email or password' };
      }
      return { error: error.message };
    }

    // Success: no error
    return { error: null };
  } catch (validationError) {
    return { error: validationError instanceof Error ? validationError.message : 'Invalid input' };
  }
}

export async function register(data: RegisterFormData) {
  try {
    // Rate limiting check
    const clientIP = 'unknown'; // In production, get real IP from headers
    if (!checkRateLimit(`register:${clientIP}:${data.email}`, 3, 60 * 60 * 1000)) {
      return { error: 'Too many registration attempts. Please try again in 1 hour.' };
    }

    // Validate and sanitize input
    const formData = new FormData();
    formData.append('email', data.email);
    formData.append('password', data.password);
    formData.append('name', data.name);
    
    const validatedData = validateAndSanitizeFormData(formData);

    const supabase = await createClient();

    const { error } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
      options: {
        data: {
          name: validatedData.name,
        },
      },
    });

    if (error) {
      // Sanitize error messages for production
      if (config.app.isProduction) {
        if (error.message.includes('already registered')) {
          return { error: 'An account with this email already exists' };
        }
        return { error: 'Registration failed. Please try again.' };
      }
      return { error: error.message };
    }

    // Success: no error
    return { error: null };
  } catch (validationError) {
    return { error: validationError instanceof Error ? validationError.message : 'Invalid input' };
  }
}

export async function logout() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { error: error.message };
  }
  return { error: null };
}

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

export async function getSession() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  return data.session;
}
