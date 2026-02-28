'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Video = {
  id: string;
  title: string;
  thumbnail_url: string | null;
};

export default function HomePage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function fetchVideos() {
      try {
        const res = await fetch('/api/videos');
        if (!res.ok) throw new Error('Błąd połączenia z API');
        const data: Video[] = await res.json();
        setVideos(data || []);
      } catch (err: any) {
        console.error('Błąd pobierania filmów:', err);
        setError(err.message || 'Nieznany błąd');
      } finally {
        setLoading(false);
      }
    }
    fetchVideos();
  }, []);

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/logout', { method: 'POST' });
      if (!res.ok) throw new Error('Nie udało się wylogować');
      router.push('/');
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Błąd przy wylogowaniu');
    }
  };

  if (loading) return <div className="p-4 text-center">Ładowanie filmów...</div>;
  if (error) return <div className="p-4 text-center text-red-600">Błąd: {error}</div>;

  return (
    <div className="p-4 max-w-5xl mx-auto">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">KubixTube</h1>
        <div className="space-x-2">
          <button
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            onClick={() => router.push('/upload-video')}
          >
            Wrzuc film
          </button>
          <button
            className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400"
            onClick={() => router.push('/canal')}
          >
            Konto
          </button>
          <button
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
            onClick={handleLogout}
          >
            Wyloguj się
          </button>
        </div>
      </header>

      {videos.length === 0 ? (
        <div className="text-center text-gray-600">Brak filmów do wyświetlenia.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {videos.map((video) => (
            <div
              key={video.id}
              className="cursor-pointer border rounded overflow-hidden shadow hover:shadow-lg transition"
              onClick={() => router.push(`/watch/${video.id}`)}
            >
              {video.thumbnail_url ? (
                <img
                  src={video.thumbnail_url}
                  alt={video.title}
                  className="w-full h-40 object-cover"
                />
              ) : (
                <div className="w-full h-40 bg-gray-200 flex items-center justify-center">
                  Brak miniatury
                </div>
              )}
              <div className="p-2 font-semibold text-center">{video.title}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}