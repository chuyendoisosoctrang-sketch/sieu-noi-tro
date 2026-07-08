import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = parseFloat(searchParams.get('lat') || '0');
    const lng = parseFloat(searchParams.get('lng') || '0');
    const radius = parseFloat(searchParams.get('radius') || '5000'); // Default 5km
    const service = searchParams.get('service');

    if (!lat || !lng || !service) {
      return NextResponse.json({ error: "Missing lat, lng, or service parameters" }, { status: 400 });
    }

    // Using ST_DWithin for ultra-fast spatial querying
    const helpers = await prisma.$queryRaw`
      SELECT 
        hp.user_id, 
        u.name, 
        u.rating,
        ST_Distance(
          hp.current_location, 
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)
        ) AS distance_meters
      FROM "HelperProfile" hp
      INNER JOIN "User" u ON hp.user_id = u.id
      WHERE 
        hp.verification_status = 'VERIFIED'
        AND ${service} = ANY(hp.services_offered)
        AND ST_DWithin(
          hp.current_location, 
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326), 
          ${radius}
        )
      ORDER BY distance_meters ASC
      LIMIT 5;
    `;

    return NextResponse.json({ helpers }, { status: 200 });
  } catch (error) {
    console.error("Find nearby helpers error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
