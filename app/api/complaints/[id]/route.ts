import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Complaint from '@/models/Complaint';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    const { id } = params;
    const body = await request.json();
    const { status, adminReply } = body;
    const hasAdminReply = Object.prototype.hasOwnProperty.call(body, 'adminReply');

    if (!status && !hasAdminReply) {
      return NextResponse.json(
        { error: 'Status or admin reply is required' },
        { status: 400 }
      );
    }
    if (hasAdminReply && typeof adminReply !== 'string') {
      return NextResponse.json({ error: 'Admin reply must be a string' }, { status: 400 });
    }

    const allowedStatuses = ['Pending', 'In Progress', 'Resolved'];
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid complaint status' }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {};
    if (status) {
      updateData.status = status;
    }
    if (hasAdminReply) updateData.adminReply = adminReply.trim();
    updateData.updatedAt = new Date();

    const complaint = await Complaint.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!complaint) {
      return NextResponse.json(
        { error: 'Complaint not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Complaint updated successfully',
      complaint,
    });
  } catch (error) {
    console.error('Error updating complaint:', error);
    return NextResponse.json(
      { error: 'Failed to update complaint' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    
    const { id } = params;
    const complaint = await Complaint.findById(id);

    if (!complaint) {
      return NextResponse.json(
        { error: 'Complaint not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ complaint });
  } catch (error) {
    console.error('Error fetching complaint:', error);
    return NextResponse.json(
      { error: 'Failed to fetch complaint' },
      { status: 500 }
    );
  }
}



