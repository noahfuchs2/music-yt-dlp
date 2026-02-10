import songsJson from "@/data/songs.json"
import { toDropboxRawUrl } from "@/lib/dropbox"

export type Song = {
  title: string
  songUrl: string
  thumbnailUrl: string
}

export function loadSongs(): Song[] {
  return (songsJson as Song[]).map((s) => ({
    ...s,
    songUrl: toDropboxRawUrl(s.songUrl),
    thumbnailUrl: toDropboxRawUrl(s.thumbnailUrl),
  }))
}
