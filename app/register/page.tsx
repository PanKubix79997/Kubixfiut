'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [channelName, setChannelName] = useState('');
  const [channelDesc, setChannelDesc] = useState('');
  const [profilePic, setProfilePic] = useState<File | null>(null);
  const [dob, setDob] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const validateAge = (dateStr: string) => {
    const dobDate = new Date(dateStr);
    const ageDiff = new Date().getTime() - dobDate.getTime();
    const age = ageDiff / (1000 * 60 * 60 * 24 * 365.25);
    return age >= 10;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');

    if (!validateAge(dob)) {
      setMessage('Masz mniej niż 10 lat, nie możesz korzystać z Kubixfiut-a');
      return;
    }

    if (profilePic && !['image/jpeg', 'image/png'].includes(profilePic.type)) {
      setMessage('Zdjęcie profilowe musi być JPG lub PNG');
      return;
    }

    setLoading(true);

    const formData = new FormData();
    // Poprawione: wszystkie wymagane pola
    formData.append('firstName', firstName);
    formData.append('lastName', lastName);
    formData.append('email', email);
    formData.append('password', password);
    formData.append('phone', phone);
    formData.append('dob', dob);
    formData.append('channel_name', channelName);
    formData.append('description', channelDesc);
    if (profilePic) formData.append('avatar', profilePic);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Błąd rejestracji');
      }

      setMessage('Rejestracja przebiegła pomyślnie!');

      // Czyścimy formularz
      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setChannelName('');
      setChannelDesc('');
      setProfilePic(null);
      setDob('');

      // Po 2 sekundach przekierowujemy na login
      setTimeout(() => router.push('/login'), 2000);
    } catch (err: any) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Rejestracja w Kubixfiut</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-semibold mb-1">Imię *</label>
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Nazwisko *</label>
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Email *</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Hasło *</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Numer telefonu *</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Nazwa kanału *</label>
          <input
            type="text"
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Opis kanału</label>
          <textarea
            value={channelDesc}
            onChange={(e) => setChannelDesc(e.target.value)}
            className="w-full border p-2 rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Zdjęcie profilowe (JPG/PNG)</label>
          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => setProfilePic(e.target.files?.[0] || null)}
            className="w-full"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Data urodzenia *</label>
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            required
            className="w-full border p-2 rounded"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
        >
          {loading ? 'Rejestracja...' : 'Zarejestruj się'}
        </button>
      </form>

      {message && <p className="mt-4">{message}</p>}
    </div>
  );
}