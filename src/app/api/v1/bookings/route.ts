import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { client_id, service_type, address, latitude, longitude, scheduled_time, duration, total_price } = body;

    // Validate inputs
    if (!client_id || !service_type || !address || !latitude || !longitude || !scheduled_time) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const bookingId = crypto.randomUUID();

    // Use $executeRaw to handle PostGIS geometry insertion correctly
    await prisma.$executeRaw`
      INSERT INTO "Booking" (id, client_id, service_type, address, location, scheduled_time, duration, total_price, status, payment_status)
      VALUES (
        ${bookingId},
        ${client_id},
        ${service_type},
        ${address},
        ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326),
        ${new Date(scheduled_time)}::timestamp,
        ${duration},
        ${total_price},
        'PENDING',
        'UNPAID'
      )
    `;

    return NextResponse.json({ message: "Booking created", bookingId }, { status: 201 });
  } catch (error) {
    console.error("Booking creation error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
