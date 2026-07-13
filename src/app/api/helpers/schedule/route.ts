import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const SCHEDULES_FILE = path.join(process.cwd(), 'helper_schedules.json');

// Get helper schedule
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const helperId = searchParams.get('helperId');
    const date = searchParams.get('date'); // Format: YYYY-MM-DD

    let schedules: any = {};
    if (fs.existsSync(SCHEDULES_FILE)) {
      schedules = JSON.parse(fs.readFileSync(SCHEDULES_FILE, 'utf-8'));
    }

    if (helperId && date) {
      const helperSchedule = schedules[helperId] || {};
      return NextResponse.json({ shifts: helperSchedule[date] || [] });
    } else if (helperId) {
      return NextResponse.json({ schedule: schedules[helperId] || {} });
    } else if (date) {
      // Return all helpers available on this date
      const availableHelpers: any = {};
      for (const hid in schedules) {
        if (schedules[hid][date] && schedules[hid][date].length > 0) {
          availableHelpers[hid] = schedules[hid][date];
        }
      }
      return NextResponse.json({ availableHelpers });
    }

    return NextResponse.json(schedules);
  } catch (error: any) {
    console.error('Schedule GET error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Update helper schedule
export async function POST(req: NextRequest) {
  try {
    const { helperId, date, shifts } = await req.json();

    if (!helperId || !date || !Array.isArray(shifts)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    let schedules: any = {};
    if (fs.existsSync(SCHEDULES_FILE)) {
      schedules = JSON.parse(fs.readFileSync(SCHEDULES_FILE, 'utf-8'));
    }

    if (!schedules[helperId]) {
      schedules[helperId] = {};
    }

    schedules[helperId][date] = shifts; // shifts could be ['MORNING', 'AFTERNOON', 'EVENING']

    fs.writeFileSync(SCHEDULES_FILE, JSON.stringify(schedules, null, 2));

    return NextResponse.json({ success: true, schedule: schedules[helperId] });
  } catch (error: any) {
    console.error('Schedule POST error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
