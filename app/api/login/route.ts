import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const JWT_SECRET = process.env.JWT_SECRET!;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Wypełnij wszystkie pola' }, { status: 400 });
    }

    // Sprawdź użytkownika w Supabase
    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      return NextResponse.json({ error: 'Nie znaleziono użytkownika' }, { status: 401 });
    }

    // Porównanie hasła (bez hashowania jak ustaliliśmy)
    if (user.password !== password) {
      return NextResponse.json({ error: 'Niepoprawne hasło' }, { status: 401 });
    }

    // Tworzymy JWT
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    // Zwracamy ciasteczko
    const response = NextResponse.json({ message: 'Zalogowano pomyślnie' });
    response.cookies.set({
      name: 'kubixfiut_token',
      value: token,
      httpOnly: true,
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 dni
    });

    return response;
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: 'Wystąpił błąd podczas logowania' }, { status: 500 });
  }
}