// app/api/register/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    // --- Pobranie pól ---
    const firstName = formData.get('firstName')?.toString() || '';
    const lastName = formData.get('lastName')?.toString() || '';
    const email = formData.get('email')?.toString() || '';
    const password = formData.get('password')?.toString() || '';
    const phone = formData.get('phone')?.toString() || '';
    const dob = formData.get('dob')?.toString() || '';
    const channelName = formData.get('channel_name')?.toString() || '';
    const channelDesc = formData.get('description')?.toString() || '';
    const avatarFile = formData.get('avatar') as File | null;

    // --- Walidacja pól ---
    if (!firstName || !lastName || !email || !password || !phone || !dob || !channelName) {
      return NextResponse.json({ error: 'Brak wymaganych pól' }, { status: 400 });
    }

    const userId = uuidv4();
    let avatarUrl: string | null = null;

    // --- Upload avatara ---
    if (avatarFile) {
      const { data: storageData, error: storageError } = await supabase.storage
        .from('avatars')
        .upload(`avatars/${userId}-${avatarFile.name}`, avatarFile.stream(), { upsert: true });

      if (storageError) {
        return NextResponse.json({ error: storageError.message }, { status: 500 });
      }

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(storageData.path);

      avatarUrl = publicUrlData?.publicUrl || null;
    }

    // --- Sprawdzenie czy email już istnieje ---
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      return NextResponse.json({ error: 'Konto z takim adresem e-mail już istnieje' }, { status: 400 });
    }

    // --- Utworzenie użytkownika i profilu w jednej funkcji SQL ---
    const { data, error } = await supabase.rpc('register_user_with_profile', {
      p_id: userId,
      p_first_name: firstName,
      p_last_name: lastName,
      p_email: email,
      p_password: password, // opcjonalnie: hashować!
      p_phone: phone,
      p_dob: dob,
      p_channel_name: channelName,
      p_channel_desc: channelDesc,
      p_avatar_url: avatarUrl
    });

    if (error) {
      console.error('Błąd tworzenia użytkownika/profilu:', error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ message: 'Rejestracja przebiegła pomyślnie!', id: userId });

  } catch (err: any) {
    console.error('REGISTER API ERROR:', err);
    return NextResponse.json({ error: err.message || 'Błąd serwera' }, { status: 500 });
  }
}