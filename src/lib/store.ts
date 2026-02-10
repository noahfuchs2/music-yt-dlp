// src/lib/store.ts
import { useState, useEffect } from "react"
import type { Song } from "./songs"

export type Playlist = {
  id: string
  name: string
  songs: Song[]
}

export function usePlaylists() {
  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    const saved = localStorage.getItem("my-music-app-playlists")
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    localStorage.setItem("my-music-app-playlists", JSON.stringify(playlists))
  }, [playlists])

  const createPlaylist = (name: string) => {
    const newPlaylist: Playlist = {
      id: crypto.randomUUID(),
      name,
      songs: [],
    }
    setPlaylists((prev) => [...prev, newPlaylist])
  }

  const addToPlaylist = (playlistId: string, song: Song) => {
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId ? { ...pl, songs: [...pl.songs, song] } : pl
      )
    )
  }

  return { playlists, createPlaylist, addToPlaylist }
}
