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

function timeAgo(dateStr: string) {
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s} sekund temu`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minut temu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} godzin temu`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} dni temu`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} miesięcy temu`;
  return `${Math.floor(mo / 12)} lat temu`;
}

// --------------------
// GET /api/videos/[id]
// --------------------
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // Pobranie wideo
    const { data: video, error: videoError } = await supabase
      .from('videos')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (!video || videoError) {
      return NextResponse.json({ error: 'Nie znaleziono filmu' }, { status: 404 });
    }

    // Kanał
    let channelData = { id: '', name: 'Nieznany kanał', avatar: '/default-avatar.png' };
    if (video.user_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, channel_name, avatar_url')
        .eq('id', video.user_id)
        .maybeSingle();

      if (profile) {
        let avatarUrl = profile.avatar_url;
        // jeśli storage bucket niepubliczny – generujemy publiczny URL
        if (avatarUrl && !avatarUrl.startsWith('http')) {
          const { data } = supabase.storage
            .from('avatars')
            .getPublicUrl(avatarUrl);
          avatarUrl = data.publicUrl;
        }

        channelData = {
          id: profile.id,
          name: profile.channel_name,
          avatar: avatarUrl || '/default-avatar.png'
        };
      }
    }

    // Video URL
    let videoUrl = video.video_url || video.file_url || '';
    if (videoUrl && !videoUrl.startsWith('http')) {
      const { data } = supabase.storage
        .from('videos')
        .getPublicUrl(videoUrl);
      videoUrl = data.publicUrl;
    }

    // Thumbnail URL
    let thumbnailUrl = video.thumbnail_url || '';
    if (thumbnailUrl && !thumbnailUrl.startsWith('http')) {
      const { data } = supabase.storage
        .from('thumbnails')
        .getPublicUrl(thumbnailUrl);
      thumbnailUrl = data.publicUrl;
    }

    // Komentarze
    const { data: commentsData } = await supabase
      .from('comments')
      .select('*')
      .eq('video_id', id)
      .order('inserted_at', { ascending: true });

    const list = commentsData || [];
    const roots = list.filter(c => !c.parent_id);
    const tree = roots.map(c => ({
      ...c,
      time_ago: timeAgo(c.inserted_at),
      replies: list
        .filter(r => r.parent_id === c.id)
        .map(r => ({ ...r, time_ago: timeAgo(r.inserted_at) }))
    }));

    // Lajki / dislajki
    const { data: likesData } = await supabase
      .from('video_likes')
      .select('is_like, user_id')
      .eq('video_id', id);

    const likesCount = likesData?.filter(l => l.is_like).length || 0;
    const dislikesCount = likesData?.filter(l => !l.is_like).length || 0;

    const userId = getUserId(req);
    const myLike = likesData?.find(l => l.user_id === userId);

    return NextResponse.json({
      id: video.id,
      title: video.title,
      description: video.description,
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl,
      time_ago: timeAgo(video.inserted_at),
      channel: channelData,
      likes: likesCount,
      dislikes: dislikesCount,
      my_reaction: myLike ? (myLike.is_like ? 'like' : 'dislike') : null,
      comments: tree
    });

  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}

// --------------------
// POST /api/videos/[id]
// --------------------
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = getUserId(req);

  if (!userId) return NextResponse.json({ error: 'Nie jesteś zalogowany' }, { status: 401 });

  const body = await req.json();
  const action = body.action;

  try {
    // Komentarz
    if (action === 'comment') {
      await supabase.from('comments').insert({
        video_id: id,
        user_id: userId,
        text: body.text,
        parent_id: body.parent_id || null
      });
      return NextResponse.json({ success: true });
    }

    // Like / Dislike
    if (action === 'like' || action === 'dislike') {
      const isLike = action === 'like';
      const { data: existing } = await supabase
        .from('video_likes')
        .select('*')
        .eq('video_id', id)
        .eq('user_id', userId)
        .maybeSingle();

      if (existing) {
        await supabase.from('video_likes').update({ is_like: isLike }).eq('id', existing.id);
      } else {
        await supabase.from('video_likes').insert({ video_id: id, user_id: userId, is_like: isLike });
      }
      return NextResponse.json({ success: true });
    }

    // Usunięcie reakcji
    if (action === 'unreact') {
      await supabase.from('video_likes').delete().eq('video_id', id).eq('user_id', userId);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Nieznana akcja' }, { status: 400 });

  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 });
  }
}