import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Complaint from '@/models/Complaint';
import { categories, departments, generateTrackingId } from '@/lib/utils';
import { NLPService } from '@/lib/nlp-service';
import { EmailService } from '@/lib/email-service';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const {
      name,
      citizenName,
      email,
      phone,
      department,
      category,
      description,
      title,
      address,
      location,
      latitude,
      longitude,
      complaintType,
      image,
      audio,
      transcription,
      images,
      documents,
    } = body;

    const resolvedName = String(citizenName ?? name ?? '').trim();
    const resolvedEmail = String(email ?? '').trim();
    const resolvedDescription = String(description ?? '').trim();
    const resolvedLocation =
      typeof location === 'string'
        ? location.trim()
        : String(location?.address ?? address ?? '').trim();
    const rawLatitude = latitude ?? location?.latitude;
    const rawLongitude = longitude ?? location?.longitude;
    const lat = rawLatitude === undefined || rawLatitude === '' ? undefined : Number(rawLatitude);
    const lng = rawLongitude === undefined || rawLongitude === '' ? undefined : Number(rawLongitude);

    if (!resolvedName || !resolvedEmail || !resolvedDescription || !resolvedLocation) {
      return NextResponse.json(
        { error: 'Name, email, description, and location are required' },
        { status: 400 }
      );
    }

    if ((lat !== undefined && !Number.isFinite(lat)) || (lng !== undefined && !Number.isFinite(lng))) {
      return NextResponse.json(
        { error: 'Location coordinates must be valid numbers' },
        { status: 400 }
      );
    }

    const nlpAnalysis = await NLPService.getInstance().classifyComplaint(resolvedDescription);
    const priorityLevel = nlpAnalysis.priority;
    const priorityScore = nlpAnalysis.priorityScore;

    let trackingId = '';
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = generateTrackingId();
      if (!(await Complaint.exists({ trackingId: candidate }))) {
        trackingId = candidate;
        break;
      }
    }
    if (!trackingId) {
      throw new Error('Unable to allocate a unique complaint tracking ID');
    }

    const submittedDepartment =
      typeof department === 'string' && departments.includes(department)
        ? department
        : undefined;
    const submittedCategory =
      typeof category === 'string' &&
      categories.includes(category) &&
      category !== 'Other'
        ? category
        : undefined;
    const routedDepartment =
      submittedDepartment ||
      nlpAnalysis.suggestedDepartment;
    const routedCategory =
      submittedCategory ||
      nlpAnalysis.category;
    const submittedTitle =
      String(title ?? '').trim() ||
      resolvedDescription.split(/[.!?\n]/, 1)[0].slice(0, 160) ||
      routedCategory;
    const complaint = await Complaint.create({
      trackingId,
      citizenName: resolvedName,
      name: resolvedName,
      email: resolvedEmail,
      title: submittedTitle,
      description: resolvedDescription,
      location: resolvedLocation,
      address: resolvedLocation,
      category: routedCategory,
      department: routedDepartment,
      phone,
      latitude: lat,
      longitude: lng,
      complaintType: complaintType || 'text',
      status: 'Pending',
      sentiment: nlpAnalysis.sentiment,
      keywords: nlpAnalysis.keywords,
      priorityScore,
      priorityLevel,
      expectedSla: nlpAnalysis.expectedSla,
      priority: priorityLevel,
      dateFiled: new Date(),
      urgency: nlpAnalysis.urgency,
      complexity: nlpAnalysis.complexity,
      tags: nlpAnalysis.tags,
      image,
      audio,
      transcription,
      images: images || [],
      documents: documents || [],
    });

    try {
      await EmailService.getInstance().sendComplaintConfirmation({
        trackingId,
        status: complaint.status,
        department: routedDepartment,
        category: routedCategory,
        complainantName: resolvedName,
        complainantEmail: resolvedEmail,
        description: resolvedDescription,
      });
    } catch (emailError) {
      console.error('Email notification failed:', emailError);
    }

    return NextResponse.json({
      success: true,
      trackingId,
      message: 'Complaint submitted successfully',
      complaint,
      nlpAnalysis: {
        sentiment: nlpAnalysis.sentiment,
        priority: priorityLevel,
        priorityScore,
        urgency: nlpAnalysis.urgency,
        complexity: nlpAnalysis.complexity,
        suggestedDepartment: routedDepartment,
        department: routedDepartment,
        category: routedCategory,
        keywords: nlpAnalysis.keywords,
        tags: nlpAnalysis.tags,
        expectedSla: nlpAnalysis.expectedSla,
      },
    });
  } catch (error) {
    console.error('Error creating complaint:', error);
    return NextResponse.json(
      { error: 'Failed to create complaint' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const department = searchParams.get('department');
    const category = searchParams.get('category');
    const priorityLevel = searchParams.get('priorityLevel');
    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, Number.parseInt(searchParams.get('limit') || '10', 10)));
    const skip = (page - 1) * limit;
    const filter: Record<string, unknown> = {};

    if (status) {
      filter.status =
        status === 'In Progress'
          ? { $in: ['In Progress', 'Escalated'] }
          : status;
    }
    if (department) filter.department = department;
    if (category) filter.category = category;
    if (priorityLevel) filter.priorityLevel = priorityLevel;

    const [
      complaints,
      total,
      allTotal,
      highPriority,
      resolved,
    ] = await Promise.all([
      Complaint.find(filter).sort({ createdAt: -1, dateFiled: -1 }).skip(skip).limit(limit),
      Complaint.countDocuments(filter),
      Complaint.countDocuments(),
      Complaint.countDocuments({ priorityLevel: { $in: ['High', 'Critical'] } }),
      Complaint.countDocuments({ status: 'Resolved' }),
    ]);
    const visibleComplaints = complaints.map((complaint) => {
      const record = complaint.toObject();
      return {
        ...record,
        status: String(record.status) === 'Escalated' ? 'In Progress' : record.status,
      };
    });

    return NextResponse.json({
      complaints: visibleComplaints,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      summary: { total: allTotal, highPriority, resolved },
    });
  } catch (error) {
    console.error('Error fetching complaints:', error);
    return NextResponse.json(
      { error: 'Failed to fetch complaints' },
      { status: 500 }
    );
  }
}
