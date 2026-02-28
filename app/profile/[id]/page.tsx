'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

interface Video {
  id: string
  title: string
  thumbnail_url: string | null
}

interface ChannelData {
  id: string
  name: string
  avatar_url: string | null
}

export default function ProfilePage() {
  const params = useParams()
  const router = useRouter()
  const channelId = params.id

  const [channel, setChannel] = useState<ChannelData | null>(null)
  const [fiutsCount, setFiutsCount] = useState(0)
  const [isSubbed, setIsSubbed] = useState(false)
  const [myId, setMyId] = useState<string | null>(null)
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!channelId) return

    async function fetchProfile() {
      setLoading(true)
      try {
        const res = await fetch(`/api/profiles/${channelId}`)
        let data
        try {
          data = await res.json()
        } catch {
          // jeśli backend zwrócił HTML lub pustą odpowiedź
          const text = await res.text()
          data = { error: text || 'Błąd serwera' }
        }

        if (data.error) {
          alert(data.error)
          return
        }

        setChannel(data.channel)
        setFiutsCount(data.fiuts_count)
        setIsSubbed(data.is_subbed)
        setMyId(data.my_id)
        setVideos(data.videos || [])
      } catch (err) {
        console.error(err)
        alert('Nie udało się pobrać danych kanału')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [channelId])

  const handleFiut = async () => {
    if (!myId || !channel) return

    if (myId === channel.id) {
      alert('Nie możesz sam siebie zafiutować!')
      return
    }

    const action = isSubbed ? 'unsub' : 'sub'

    try {
      const res = await fetch(`/api/profiles/${channel.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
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

      // Zaktualizuj stan
      setIsSubbed(!isSubbed)
      setFiutsCount((prev) => prev + (action === 'sub' ? 1 : -1))
    } catch (err) {
      console.error(err)
      alert('Nie udało się wykonać akcji')
    }
  }

  if (loading) return <div className="p-4">Ładowanie...</div>
  if (!channel) return <div className="p-4">Nie znaleziono kanału</div>

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      {/* Nagłówek kanału */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <img
            src={channel.avatar_url || '/default-avatar.png'}
            alt={channel.name}
            className="w-20 h-20 rounded-full object-cover"
          />
          <div>
            <h1 className="text-2xl font-bold">{channel.name}</h1>
            <p className="text-gray-600">
              {fiutsCount === 0
                ? 'ten kanał nie ma żadnych fiutów'
                : fiutsCount === 1
                ? 'ten kanał ma 1 fiuta'
                : `ten kanał ma ${fiutsCount} fiutów`}
            </p>
          </div>
        </div>

        {/* Przycisk Zafiutuj/Odfiutuj */}
        {myId !== channel.id && (
          <button
            onClick={handleFiut}
            className={`px-4 py-2 rounded font-semibold ${
              isSubbed ? 'bg-gray-400 text-white' : 'bg-red-600 text-white'
            }`}
          >
            {isSubbed ? 'Odfiutuj kanał' : 'Zafiutuj kanał'}
          </button>
        )}
      </div>

      {/* Lista filmów */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {videos.length === 0 && (
          <p className="text-gray-600 col-span-full">Ten kanał nie ma żadnych filmów</p>
        )}
        {videos.map((v) => (
          <div
            key={v.id}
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
        ))}
      </div>
    </div>
  )
}