'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function UploadVideoPage() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUpload = async () => {
    if (!title || !videoFile) {
      setError('Podaj tytuł i plik wideo');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('video', videoFile);
      if (thumbnailFile) formData.append('thumbnail', thumbnailFile);

      const res = await fetch('/api/videos/add', {
        method: 'POST',
        body: formData
      });

      // Bezpieczne parsowanie JSON
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error('Niepoprawna odpowiedź z serwera');
      }

      if (!res.ok || data.error) {
        throw new Error(data.error || 'Błąd przesyłania filmu');
      }

      // Sukces → przekierowanie na stronę filmu
      router.push(`/watch/${data.id}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Nie udało się przesłać filmu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold">Prześlij nowy film</h1>

      {error && <p className="text-red-600 font-semibold">{error}</p>}

      {/* Tytuł */}
      <div className="flex flex-col">
        <label className="font-semibold mb-1">Tytuł filmu</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="border rounded p-2"
          placeholder="Wpisz tytuł filmu"
        />
      </div>

      {/* Opis */}
      <div className="flex flex-col">
        <label className="font-semibold mb-1">Opis filmu</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="border rounded p-2"
          placeholder="Wpisz opis filmu"
          rows={4}
        />
      </div>

      {/* Plik wideo */}
      <div className="flex flex-col">
        <label className="font-semibold mb-1">Plik wideo</label>
        <input
          type="file"
          accept="video/*"
          onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
        />
      </div>

      {/* Miniatura */}
      <div className="flex flex-col">
        <label className="font-semibold mb-1">Miniatura (opcjonalnie)</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
        />
      </div>

      {/* Przycisk */}
      <button
        onClick={handleUpload}
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded"
      >
        {loading ? 'Przesyłanie...' : 'Prześlij film'}
      </button>
    </div>
  );
}