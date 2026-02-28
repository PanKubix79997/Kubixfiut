'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface Comment {
  id: string;
  author: string;
  text: string;
  time_ago: string;
  replies?: Comment[];
}

interface Channel {
  id: string;
  name: string;
  avatar: string;
}

interface Video {
  id: string;
  title: string;
  description?: string;
  video_url: string;
  thumbnail_url?: string;
  time_ago: string;
  channel: Channel;
  likes: number;
  dislikes: number;
  my_reaction: 'like' | 'dislike' | null;
  comments: Comment[];
}

export default function WatchPage() {
  const { id } = useParams();
  const router = useRouter();

  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [reacting, setReacting] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchVideo = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/videos/${id}`);
        const data = await res.json();

        if (!res.ok || data.error) {
          setError(data.error || 'Nie znaleziono filmu');
          setVideo(null);
        } else {
          // Ustaw domyślny kanał jeśli brak
          if (!data.channel) {
            data.channel = { id: '', name: 'Nieznany kanał', avatar: '/default-avatar.png' };
          }
          setVideo(data);
        }
      } catch (err) {
        console.error(err);
        setError('Błąd połączenia z serwerem');
        setVideo(null);
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();
  }, [id]);

  // Dodawanie komentarza
  const handleComment = async () => {
    if (!video || !newComment.trim()) return;

    try {
      const res = await fetch(`/api/videos/${video.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'comment', text: newComment }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Błąd dodawania komentarza');

      const comment: Comment = {
        id: Date.now().toString(),
        author: 'Ty',
        text: newComment,
        time_ago: 'teraz',
        replies: [],
      };
      setVideo({ ...video, comments: [...video.comments, comment] });
      setNewComment('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Like / Dislike
  const handleReaction = async (type: 'like' | 'dislike') => {
    if (!video) return;
    setReacting(true);

    try {
      const action = video.my_reaction === type ? 'unreact' : type;
      const res = await fetch(`/api/videos/${video.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Błąd reakcji');

      let likes = video.likes;
      let dislikes = video.dislikes;
      let my_reaction: 'like' | 'dislike' | null = video.my_reaction;

      if (action === 'unreact') {
        if (video.my_reaction === 'like') likes--;
        if (video.my_reaction === 'dislike') dislikes--;
        my_reaction = null;
      } else {
        if (video.my_reaction === 'like' && action === 'dislike') { likes--; dislikes++; my_reaction = 'dislike'; }
        else if (video.my_reaction === 'dislike' && action === 'like') { dislikes--; likes++; my_reaction = 'like'; }
        else if (!video.my_reaction) { if (action === 'like') likes++; else dislikes++; my_reaction = action; }
      }

      setVideo({ ...video, likes, dislikes, my_reaction });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setReacting(false);
    }
  };

  if (loading) return <p>Ładowanie filmu...</p>;
  if (error || !video) return <p className="text-red-600 font-bold">{error || 'Nie znaleziono filmu'}</p>;

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold">{video.title}</h1>
      {video.description && <p className="text-gray-700">{video.description}</p>}

      {/* Kanał */}
      <div className="flex items-center mt-2 space-x-3">
        <img
          src={video.channel.avatar}
          alt={video.channel.name}
          className="w-10 h-10 rounded-full cursor-pointer"
          onClick={() => video.channel.id && router.push(`/profile/${video.channel.id}`)}
        />
        <span className="font-semibold">{video.channel.name}</span>
        <span className="text-gray-500 ml-auto">{video.time_ago}</span>
      </div>

      {/* Wideo */}
      <video
        src={video.video_url}
        controls
        poster={video.thumbnail_url || undefined}
        className="w-full mt-4 rounded shadow"
      />

      {/* Lajki / Dislajki */}
      <div className="flex space-x-4 mt-2">
        <button
          className={`px-3 py-1 rounded ${video.my_reaction === 'like' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
          onClick={() => handleReaction('like')}
          disabled={reacting}
        >
          👍 {video.likes}
        </button>
        <button
          className={`px-3 py-1 rounded ${video.my_reaction === 'dislike' ? 'bg-red-600 text-white' : 'bg-gray-200'}`}
          onClick={() => handleReaction('dislike')}
          disabled={reacting}
        >
          👎 {video.dislikes}
        </button>
      </div>

      {/* Komentarze */}
      <div className="mt-6 space-y-3">
        <h2 className="font-bold text-xl">Komentarze</h2>
        <div className="flex space-x-2">
          <input
            type="text"
            className="border p-2 rounded w-full"
            placeholder="Dodaj komentarz..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
          />
          <button className="bg-blue-600 text-white px-4 py-2 rounded" onClick={handleComment}>Dodaj</button>
        </div>

        {(video.comments || []).map((c) => (
          <div key={c.id} className="border-b pb-2">
            <p className="font-semibold">{c.author} · <span className="text-gray-500">{c.time_ago}</span></p>
            <p>{c.text}</p>
            {c.replies && c.replies.length > 0 && (
              <div className="ml-4 mt-2 space-y-1">
                {c.replies.map((r) => (
                  <div key={r.id} className="border-l pl-2">
                    <p className="font-semibold">{r.author} · <span className="text-gray-500">{r.time_ago}</span></p>
                    <p>{r.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}