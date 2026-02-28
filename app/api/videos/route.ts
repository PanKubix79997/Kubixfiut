// app/api/videos/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
  try {
    const { data, error } = await supabaseAdmin
      .from('videos')
      .select('id, title, file_url, thumbnail_url, user_id')
      .order('inserted_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Opcjonalnie możesz dodać "uploaded_by" zamiast user_id
    const videos = data.map((v: any) => ({
      id: v.id,
      title: v.title,
      file_url: v.file_url,
      thumbnail_url: v.thumbnail_url,
      uploaded_by: v.user_id, // jeśli masz tabelę users, można pobrać imię
    }));

    return NextResponse.json(videos);
  } catch (err: any) {
    console.error('Unexpected error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}