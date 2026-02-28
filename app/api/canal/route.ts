import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import jwt from 'jsonwebtoken'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// --- Pobranie userId z tokena ---
function getUserId(req: NextRequest) {
  const token = req.cookies.get('kubixfiut_token')?.value
  if (!token) return null
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string }
    return decoded.id
  } catch {
    return null
  }
}

// --------------------
// GET /api/canal
// --------------------
export async function GET(req: NextRequest) {
  const userId = getUserId(req)
  if (!userId) return NextResponse.json({ error: 'Nie jesteś zalogowany' }, { status: 401 })

  try {
    // --- Pobranie kanału z users ---
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, channel_name, avatar_url, first_name, last_name, channel_desc')
      .eq('id', userId)
      .single()

    if (userError || !user) {
      return NextResponse.json({ error: 'Nie znaleziono kanału' }, { status: 404 })
    }

    // --- Wszystkie filmy użytkownika (publiczne i niepubliczne) ---
    const { data: videos, error: videosError } = await supabase
      .from('videos')
      .select('id, title, thumbnail_url')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (videosError) console.error(videosError)

    return NextResponse.json({
      channel: {
        id: user.id,
        name: user.channel_name,
        avatar_url: user.avatar_url,
        first_name: user.first_name,
        last_name: user.last_name,
        description: user.channel_desc
      },
      videos: videos || []
    })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: 'Błąd serwera' }, { status: 500 })
  }
}

// --------------------
// POST /api/canal
// --------------------
export async function POST(req: NextRequest) {
  const userId = getUserId(req)
  if (!userId) return NextResponse.json({ error: 'Nie jesteś zalogowany' }, { status: 401 })

  const body = await req.json()
  const action = body.action

  try {
    // --- Usuń film ---
    if (action === 'delete_video') {
      const videoId = body.video_id
      if (!videoId) return NextResponse.json({ error: 'Brak ID filmu' }, { status: 400 })

      // Pobranie filmu żeby sprawdzić właściciela
      const { data: video, error: videoError } = await supabase
        .from('videos')
        .select('*')
        .eq('id', videoId)
        .single()

      if (videoError || !video) return NextResponse.json({ error: 'Nie znaleziono filmu' }, { status: 404 })
      if (video.user_id !== userId) return NextResponse.json({ error: 'Nie możesz usuwać cudzych filmów' }, { status: 403 })

      // Usuń komentarze
      await supabase.from('comments').delete().eq('video_id', videoId)

      // Usuń lajki
      await supabase.from('video_likes').delete().eq('video_id', videoId)

      // Usuń pliki z storage
      if (video.file_url) await supabase.storage.from('videos').remove([video.file_url])
      if (video.thumbnail_url) await supabase.storage.from('thumbnails').remove([video.thumbnail_url])

      // Usuń wpis z tabeli videos
      await supabase.from('videos').delete().eq('id', videoId)

      return NextResponse.json({ success: true })
    }

    // --- Zarządzaj kanałem ---
    if (action === 'manage_channel') {
      const { channel_name, channel_desc, first_name, last_name, avatar_file } = body

      let avatarUrl = null
      if (avatar_file) {
        const { data: storageData, error: storageError } = await supabase.storage
          .from('avatars')
          .upload(`avatars/${userId}-${Date.now()}`, avatar_file, { upsert: true })
        if (storageError) return NextResponse.json({ error: storageError.message }, { status: 500 })
        const { data } = supabase.storage.from('avatars').getPublicUrl(storageData.path)
        avatarUrl = data.publicUrl
      }

      const { error: updateError } = await supabase
        .from('users')
        .update({
          channel_name,
          channel_desc,
          first_name,
          last_name,
          avatar_url: avatarUrl || undefined
        })
        .eq('id', userId)

      if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    // --- Usuń konto ---
    if (action === 'delete_account') {
      // Usuń wszystkie filmy użytkownika
      const { data: videos } = await supabase.from('videos').select('id, file_url, thumbnail_url').eq('user_id', userId)
      for (const v of videos || []) {
        await supabase.from('comments').delete().eq('video_id', v.id)
        await supabase.from('video_likes').delete().eq('video_id', v.id)
        if (v.file_url) await supabase.storage.from('videos').remove([v.file_url])
        if (v.thumbnail_url) await supabase.storage.from('thumbnails').remove([v.thumbnail_url])
      }
      await supabase.from('videos').delete().eq('user_id', userId)

      // Usuń konto z users
      await supabase.from('users').delete().eq('id', userId)

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Nieznana akcja' }, { status: 400 })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: err.message || 'Błąd serwera' }, { status: 500 })
  }
}