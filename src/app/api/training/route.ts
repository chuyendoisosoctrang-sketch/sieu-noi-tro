import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/server-auth';

const submitQuizSchema = z.object({
  moduleId: z.string().min(1),
  answers: z.array(z.number().int().min(0)),
});

export async function GET(req: NextRequest) {
  const auth = requireAuth(req, ['helper', 'admin']);
  if (!auth.ok) return auth.response;

  try {
    const { payload, supabaseAdmin } = auth;

    const [{ data: modules, error }, { data: progress }] = await Promise.all([
      supabaseAdmin.from('training_modules').select('*').order('sort_order', { ascending: true }),
      payload.actorType === 'helper'
        ? supabaseAdmin.from('helper_training_progress').select('*').eq('helper_id', payload.sub)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    if (error) throw error;

    const progressMap = new Map((progress || []).map((p: any) => [p.module_id, p]));
    const enriched = (modules || []).map((m: any) => ({
      ...m,
      progress: progressMap.get(m.id) || null,
    }));

    return NextResponse.json({ modules: enriched });
  } catch (error) {
    console.error('Training GET error:', error);
    return NextResponse.json({ error: 'Không thể tải danh sách khóa đào tạo' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req, ['helper', 'admin']);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const { payload, supabaseAdmin } = auth;

    // Admin creating/updating a training module
    if (payload.role === 'admin' && body.action === 'UPSERT_MODULE') {
      const { id, title, category_name, description, video_url, sop_steps, quiz_questions, passing_score, reward_points } =
        body;
      if (!id || !title || !category_name) {
        return NextResponse.json({ error: 'Thiếu thông tin khóa đào tạo' }, { status: 400 });
      }
      const { data, error } = await supabaseAdmin
        .from('training_modules')
        .upsert({
          id,
          title,
          category_name,
          description: description || '',
          video_url: video_url || null,
          sop_steps: sop_steps || [],
          quiz_questions: quiz_questions || [],
          passing_score: passing_score || 80,
          reward_points: reward_points || 100,
        })
        .select()
        .single();
      if (error) throw error;
      return NextResponse.json({ module: data });
    }

    // Helper submitting quiz
    const parsed = submitQuizSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu bài kiểm tra không hợp lệ' }, { status: 400 });
    }

    const { moduleId, answers } = parsed.data;
    const { data: mod, error: modErr } = await supabaseAdmin
      .from('training_modules')
      .select('*')
      .eq('id', moduleId)
      .single();

    if (modErr || !mod) {
      return NextResponse.json({ error: 'Không tìm thấy khóa đào tạo' }, { status: 404 });
    }

    const questions: Array<{ answer: number }> = Array.isArray(mod.quiz_questions)
      ? mod.quiz_questions
      : [];
    if (questions.length === 0) {
      return NextResponse.json({ error: 'Khóa học chưa có câu hỏi kiểm tra' }, { status: 400 });
    }

    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.answer) correctCount += 1;
    });

    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= Number(mod.passing_score || 80);

    const { data: prevProgress } = await supabaseAdmin
      .from('helper_training_progress')
      .select('passed')
      .eq('helper_id', payload.sub)
      .eq('module_id', moduleId)
      .maybeSingle();

    await supabaseAdmin.from('helper_training_progress').upsert(
      {
        helper_id: payload.sub,
        module_id: moduleId,
        score,
        passed,
        completed_at: new Date().toISOString(),
      },
      { onConflict: 'helper_id,module_id' }
    );

    // If newly passed, unlock skill + reward points + check if all required modules passed
    if (passed && !prevProgress?.passed) {
      const [{ data: helper }, { data: allModules }, { data: allProgress }] = await Promise.all([
        supabaseAdmin
          .from('helpers')
          .select('skills, reward_points')
          .eq('id', payload.sub)
          .single(),
        supabaseAdmin.from('training_modules').select('id, is_required'),
        supabaseAdmin
          .from('helper_training_progress')
          .select('module_id, passed')
          .eq('helper_id', payload.sub),
      ]);

      const currentSkills: string[] = Array.isArray(helper?.skills) ? helper.skills : [];
      const nextSkills = currentSkills.includes(mod.category_name)
        ? currentSkills
        : [...currentSkills, mod.category_name];

      const passedSet = new Set(
        (allProgress || []).filter((p: any) => p.passed).map((p: any) => p.module_id)
      );
      passedSet.add(moduleId);

      const requiredModules = (allModules || []).filter((m: any) => m.is_required);
      const allRequiredPassed = requiredModules.every((m: any) => passedSet.has(m.id));

      await supabaseAdmin
        .from('helpers')
        .update({
          skills: nextSkills,
          reward_points: Number(helper?.reward_points || 0) + Number(mod.reward_points || 50),
          training_passed: allRequiredPassed,
          ...(allRequiredPassed ? { level: 'CERTIFIED_PRO' } : {}),
        })
        .eq('id', payload.sub);

      await supabaseAdmin.from('notifications').insert({
        helper_id: payload.sub,
        target_role: 'HELPER',
        title: `Hoàn thành đào tạo: ${mod.title}`,
        message: `Chúc mừng! Bạn đạt ${score}% và nhận +${mod.reward_points || 50} điểm bReward. Kỹ năng "${mod.category_name}" đã được mở khóa.`,
        type: 'TRAINING',
      });
    }

    return NextResponse.json({ score, passed, correctCount, totalQuestions: questions.length });
  } catch (error) {
    console.error('Training POST error:', error);
    return NextResponse.json({ error: 'Không thể chấm bài đào tạo' }, { status: 500 });
  }
}
