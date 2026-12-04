import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const mongoose = await connectDB();
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error('MongoDB connection is not initialized');
    }

    await db.admin().ping();

    return NextResponse.json({ ok: true, db: 'connected', timestamp });
  } catch (error) {
    console.error('Health check could not reach MongoDB:', error);
    return NextResponse.json(
      { ok: false, db: 'disconnected', timestamp },
      { status: 503 }
    );
  }
}
