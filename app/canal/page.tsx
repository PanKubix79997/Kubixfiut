'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Video {
  id: string
  title: string
  thumbnail_url: string | null
}

interface ChannelData {
  id: string
  name: string
  avatar_url: string | null
  first_name: string
  last_name: string
  description: string | null
}

export default function CanalPage() {
  const router = useRouter()
  const [channel, setChannel] = useState<ChannelData | null>(null)
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCanal() {
      setLoading(true)
      try {
        const res = await fetch('/api/canal')
        let data
        try {
          data = await res.json()
        } catch {
          const text = await res.text()
          data = { error: text || 'Błąd serwera' }
        }

        if (data.error) {
          alert(data.error)
          return
        }

        setChannel(data.channel)
        setVideos(data.videos || [])
      } catch (err) {
        console.error(err)
        alert('Nie udało się pobrać danych kanału')
      } finally {
        setLoading(false)
      }
    }

    fetchCanal()
  }, [])

  const handleDeleteVideo = async (videoId: string) => {
    if (!confirm('Czy na pewno chcesz usunąć ten film?')) return
    try {
      const res = await fetch(`/api/canal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_video', video_id: videoId })
      })
      let data
      try {
        data = await res.json()
      } catch {
        const text = await res.text()
        data = { error: text || 'Niepoprawna odpowiedź z serwera' }
      }

      if (data.error) {
        alert(data.error)
        return
      }

      setVideos((prev) => prev.filter((v) => v.id !== videoId))
    } catch (err) {
      console.error(err)
      alert('Nie udało się usunąć filmu')
    }
  }

  const handleManageChannel = () => {
    router.push('/canal/manage') // strona do edycji kanału
  }

  const handleDeleteAccount = async () => {
    if (!confirm('Czy na pewno chcesz usunąć konto? Ta operacja jest nieodwracalna.')) return
    try {
      const res = await fetch('/api/canal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_account' })
      })
      let data
      try {
        data = await res.json()
      } catch {
        const text = await res.text()
        data = { error: text || 'Niepoprawna odpowiedź z serwera' }
      }

      if (data.error) {
        alert(data.error)
        return
      }

      alert('Konto zostało usunięte')
      router.push('/') // po usunięciu przenosimy na główną
    } catch (err) {
      console.error(err)
      alert('Nie udało się usunąć konta')
    }
  }

  if (loading) return <div className="p-4">Ładowanie...</div>
  if (!channel) return <div className="p-4">Nie znaleziono kanału</div>

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-6">
      {/* Nagłówek kanału */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img
            src={channel.avatar_url || '/default-avatar.png'}
            alt={channel.name}
            className="w-24 h-24 rounded-full object-cover"
          />
          <div>
            <h1 className="text-2xl font-bold">{channel.name}</h1>
            <p>{channel.first_name} {channel.last_name}</p>
            {channel.description && <p className="text-gray-600">{channel.description}</p>}
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleManageChannel}
            className="px-4 py-2 bg-blue-600 text-white rounded font-semibold"
          >
            Zarządzaj kanałem
          </button>
          <button
            onClick={handleDeleteAccount}
            className="px-4 py-2 bg-red-600 text-white rounded font-semibold"
          >
            Usuń konto
          </button>
        </div>
      </div>

      {/* Lista filmów */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {videos.length === 0 && <p className="text-gray-600 col-span-full">Brak filmów</p>}
        {videos.map((v) => (
          <div key={v.id} className="relative">
            <div
              className="cursor-pointer"
              onClick={() => router.push(`/watch/${v.id}`)}
            >
              <img
                src={v.thumbnail_url || '/default-thumbnail.png'}
                alt={v.title}
                className="w-full h-48 object-cover rounded"
              />
              <p className="mt-2 font-semibold text-center">{v.title}</p>
            </div>
            {/* Kosz do usuwania filmu */}
            <button
              onClick={() => handleDeleteVideo(v.id)}
              className="absolute top-2 right-2 bg-red-600 text-white p-1 rounded-full"
              title="Usuń film"
            >
              🗑
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}