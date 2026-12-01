import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  const auth = requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { supabaseAdmin } = auth;
    const { data, error } = await supabaseAdmin
      .from('helper_verifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Generate short-lived signed URLs for private 'verifications' bucket
    const verifications = await Promise.all(
      (data || []).map(async (v: any) => {
        let frontSignedUrl = v.id_front_url;
        let backSignedUrl = v.id_back_url;

        if (v.id_front_url && !v.id_front_url.startsWith('http')) {
          const { data: signed } = await supabaseAdmin.storage
            .from('verifications')
            .createSignedUrl(v.id_front_url, 3600);
          if (signed?.signedUrl) frontSignedUrl = signed.signedUrl;
        }

        if (v.id_back_url && !v.id_back_url.startsWith('http')) {
          const { data: signed } = await supabaseAdmin.storage
            .from('verifications')
            .createSignedUrl(v.id_back_url, 3600);
          if (signed?.signedUrl) backSignedUrl = signed.signedUrl;
        }

        return {
          ...v,
          front_signed_url: frontSignedUrl,
          back_signed_url: backSignedUrl,
        };
      })
    );

    return NextResponse.json({ verifications });
  } catch (error) {
    console.error('Admin fetch verifications error:', error);
    return NextResponse.json({ error: 'Lỗi máy chủ' }, { status: 500 });
  }
}
