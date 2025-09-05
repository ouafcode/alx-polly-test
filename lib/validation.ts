import { z } from 'zod';

/**
 * Password validation schema with security requirements
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must be less than 128 characters')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character');

/**
 * Email validation schema
 */
export const emailSchema = z
  .string()
  .email('Please enter a valid email address')
  .max(254, 'Email address is too long')
  .toLowerCase()
  .trim();

/**
 * Name validation schema
 */
export const nameSchema = z
  .string()
  .min(2, 'Name must be at least 2 characters long')
  .max(100, 'Name must be less than 100 characters')
  .regex(/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens, and apostrophes')
  .trim();

/**
 * Input sanitization function
 */
export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, ''); // Remove event handlers
}

/**
 * Validate and sanitize form data
 */
export function validateAndSanitizeFormData(data: FormData) {
  const email = sanitizeInput(data.get('email') as string || '');
  const password = data.get('password') as string || '';
  const name = sanitizeInput(data.get('name') as string || '');
  const confirmPassword = data.get('confirmPassword') as string || '';

  // Validate email
  const emailResult = emailSchema.safeParse(email);
  if (!emailResult.success) {
    throw new Error(emailResult.error.errors[0].message);
  }

  // Validate password
  const passwordResult = passwordSchema.safeParse(password);
  if (!passwordResult.success) {
    throw new Error(passwordResult.error.errors[0].message);
  }

  // Validate name (if provided)
  if (name) {
    const nameResult = nameSchema.safeParse(name);
    if (!nameResult.success) {
      throw new Error(nameResult.error.errors[0].message);
    }
  }

  // Check password confirmation
  if (confirmPassword && password !== confirmPassword) {
    throw new Error('Passwords do not match');
  }

  return {
    email: emailResult.data,
    password: passwordResult.data,
    name: name ? nameSchema.parse(name) : undefined,
  };
}

/**
 * Rate limiting check (simple in-memory implementation)
 * In production, use Redis or a proper rate limiting service
 */
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(identifier: string, maxAttempts: number = 5, windowMs: number = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const key = identifier;
  const current = rateLimitMap.get(key);

  if (!current || now > current.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (current.count >= maxAttempts) {
    return false;
  }

  current.count++;
  return true;
}

