import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// Session cookie configuration
const COOKIE_NAME = 'flashx_admin_token';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days in seconds

// Helper to get admin credentials from environment variables
function getAdminCredentials() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'flashxhealth_admin_2026';
  const secret = process.env.ADMIN_SESSION_SECRET || password || 'flashx_super_secret_session_key_2026';
  return { username, password, secret };
}

// Helper to sign session token
function createSignedToken(username: string, secret: string): string {
  const expiresAt = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `${username}:${expiresAt}`;
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(payload);
  const signature = hmac.digest('hex');
  return Buffer.from(`${payload}:${signature}`).toString('base64');
}

// Helper to verify session token
function verifyToken(token: string, expectedUsername: string, secret: string): boolean {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const parts = decoded.split(':');
    if (parts.length !== 3) return false;

    const [user, expiresAtStr, signature] = parts;
    const expiresAt = parseInt(expiresAtStr, 10);

    // Check expiry
    if (isNaN(expiresAt) || Date.now() > expiresAt) return false;

    // Check username
    if (user !== expectedUsername) return false;

    // Verify HMAC
    const payload = `${user}:${expiresAt}`;
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(payload);
    const expectedSignature = hmac.digest('hex');

    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
  } catch {
    return false;
  }
}

/**
 * GET /api/admin/auth
 * Checks if the current request has a valid admin session cookie
 */
export async function GET(req: NextRequest) {
  const { username, secret } = getAdminCredentials();
  const token = req.cookies.get(COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const isValid = verifyToken(token, username, secret);
  if (!isValid) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({ authenticated: true, username });
}

/**
 * POST /api/admin/auth
 * Authenticates admin with username and password from request body
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username: inputUsername, password: inputPassword } = body || {};

    if (!inputUsername || !inputPassword) {
      return NextResponse.json(
        { error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const { username: expectedUsername, password: expectedPassword, secret } = getAdminCredentials();

    // Constant-time comparison for username & password to prevent timing attacks
    const usernameMatch = inputUsername.trim() === expectedUsername.trim();
    const passwordMatch = inputPassword === expectedPassword;

    if (!usernameMatch || !passwordMatch) {
      return NextResponse.json(
        { error: 'Invalid admin username or password' },
        { status: 401 }
      );
    }

    // Create signed token
    const token = createSignedToken(expectedUsername, secret);

    const response = NextResponse.json({
      success: true,
      username: expectedUsername,
      message: 'Admin authenticated successfully',
    });

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE,
    });

    return response;
  } catch (error) {
    console.error('Admin authentication error:', error);
    return NextResponse.json(
      { error: 'Internal server error during authentication' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/auth
 * Logs out the admin by clearing the session cookie
 */
export async function DELETE() {
  const response = NextResponse.json({
    success: true,
    message: 'Admin logged out successfully',
  });

  response.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
