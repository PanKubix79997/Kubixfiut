import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function getUserId(req: NextRequest) {
  const token = req.cookies.get('kubixfiut_token')?.value;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };
    return decoded.id;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  const userId = getUserId(req);
  if (!userId) return NextResponse.json({ error: 'Nie jesteś zalogowany' }, { status: 401 });

  const formData = await req.formData();
  const title = formData.get('title')?.toString();
  const description = formData.get('description')?.toString() || '';
  const videoFile = formData.get('video') as File;
  const thumbnailFile = formData.get('thumbnail') as File | null;

  if (!title || !videoFile) {
    return NextResponse.json({ error: 'Brakuje tytułu lub pliku wideo' }, { status: 400 });
  }

  try {
    // Upload wideo
    const videoPath = `videos/${Date.now()}_${videoFile.name}`;
    const { error: videoError } = await supabase.storage.from('videos').upload(videoPath, videoFile);
    if (videoError) throw videoError;

    // Upload miniatury
    let thumbnailPath: string | null = null;
    if (thumbnailFile) {
      thumbnailPath = `thumbnails/${Date.now()}_${thumbnailFile.name}`;
      const { error: thumbError } = await supabase.storage.from('thumbnails').upload(thumbnailPath, thumbnailFile);
      if (thumbError) throw thumbError;
    }

    // Utwórz wpis w tabeli videos
    const { data: videoData, error: insertError } = await supabase
      .from('videos')
      .insert({
        user_id: userId,
        title,
        description,
        file_url: videoPath,
        thumbnail_url: thumbnailPath
      })
      .select()
      .single();

    if (insertError || !videoData) throw insertError;

    return NextResponse.json({ id: videoData.id });

  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || 'Błąd serwera' }, { status: 500 });
  }
}