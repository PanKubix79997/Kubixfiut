// app/api/profiles/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import jwt from 'jsonwebtoken'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// -------- auth --------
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

// -------- GET /api/profiles/[id] --------
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: channelId } = await params

  try {
    // 1️⃣ Pobranie kanału z USERS
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, channel_name, avatar_url')
      .eq('id', channelId)
      .maybeSingle()

    if (!user || userError) {
      return NextResponse.json({ error: 'Nie znaleziono kanału' }, { status: 404 })
    }

    // 2️⃣ Liczba fiutów (subskrypcji)
    const { data: fiuts } = await supabase
      .from('channel_fiuts')
      .select('id')
      .eq('channel_id', channelId)

    const fiutsCount = fiuts?.length || 0

    // 3️⃣ Czy zalogowany użytkownik subskrybuje kanał
    const myId = getUserId(req)
    let isSubbed = false
    if (myId) {
      const { data } = await supabase
        .from('channel_fiuts')
        .select('id')
        .eq('channel_id', channelId)
        .eq('user_id', myId)
        .maybeSingle()
      isSubbed = !!data
    }

    // 4️⃣ Filmy kanału (tylko publiczne)
    const { data: videos } = await supabase
      .from('videos')
      .select('id, title, thumbnail_url')
      .eq('user_id', channelId)
      .eq('is_public', true)
      .order('created_at', { ascending: false })

    return NextResponse.json({
      channel: {
        id: user.id,
        name: user.channel_name,
        avatar_url: user.avatar_url || '/default-avatar.png'
      },
      fiuts_count: fiutsCount,
      is_subbed: isSubbed,
      my_id: myId,
      videos: videos || []
    })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: err.message || 'Błąd serwera' }, { status: 500 })
  }
}

// -------- POST /api/profiles/[id] --------
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: channelId } = await params
  const myId = getUserId(req)

  if (!myId) {
    return NextResponse.json({ error: 'Nie jesteś zalogowany' }, { status: 401 })
  }
  if (myId === channelId) {
    return NextResponse.json({ error: 'Nie możesz sam siebie zafiutować' }, { status: 400 })
  }

  try {
    const body = await req.json()
    const action = body.action

    if (action === 'sub') {
      // Dodanie fiuta jeśli jeszcze nie istnieje
      const { data: existing } = await supabase
        .from('channel_fiuts')
        .select('id')
        .eq('channel_id', channelId)
        .eq('user_id', myId)
        .maybeSingle()

      if (!existing) {
        const { error: insertError } = await supabase
          .from('channel_fiuts')
          .insert({ channel_id: channelId, user_id: myId })

        if (insertError) {
          return NextResponse.json({ error: insertError.message }, { status: 500 })
        }
      }

      return NextResponse.json({ success: true })
    }

    if (action === 'unsub') {
      // Usunięcie fiuta
      const { error: deleteError } = await supabase
        .from('channel_fiuts')
        .delete()
        .eq('channel_id', channelId)
        .eq('user_id', myId)

      if (deleteError) {
        return NextResponse.json({ error: deleteError.message }, { status: 500 })
      }

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Nieznana akcja' }, { status: 400 })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: err.message || 'Błąd serwera' }, { status: 500 })
  }
}