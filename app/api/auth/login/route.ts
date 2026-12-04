import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AdminUser from '@/models/AdminUser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const dynamic = 'force-dynamic';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

async function seedInitialAdmin() {
  if ((await AdminUser.countDocuments()) !== 0) {
    return;
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const email = (
    process.env.ADMIN_EMAIL ||
    (isProduction ? '' : 'admin@grievancego.in')
  )
    .trim()
    .toLowerCase();
  const password =
    process.env.ADMIN_PASSWORD || (isProduction ? '' : 'Admin@123');

  if (!email || !password) {
    throw new Error(
      'No admin exists. Configure ADMIN_EMAIL and ADMIN_PASSWORD before logging in.'
    );
  }
  if (isProduction && password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters in production.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await AdminUser.create({
      name: process.env.ADMIN_NAME?.trim() || 'GrievanceGo Admin',
      email,
      passwordHash,
      role: 'admin',
    });
  } catch (error) {
    if (!isDuplicateKeyError(error) || (await AdminUser.countDocuments()) === 0) {
      throw error;
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    await seedInitialAdmin();

    const body = await request.json();
    const email = String(body.email ?? body.username ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const admin = await AdminUser.findOne({ email }).select('+passwordHash');

    if (!admin) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error('JWT_SECRET is not configured');
      return NextResponse.json(
        { error: 'Authentication is not configured' },
        { status: 500 }
      );
    }

    const token = jwt.sign(
      { 
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
      jwtSecret,
      { expiresIn: '24h' }
    );

    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });

    response.cookies.set('admin-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Error during login:', error);
    return NextResponse.json(
      { error: 'Login failed' },
      { status: 500 }
    );
  }
}



