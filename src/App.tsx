// src/App.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { loadSongs, type Song } from "@/lib/songs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function App() {
  const songs = useMemo(() => loadSongs(), []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentSong = songs[currentIndex];

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const onTime = () => setCurrentTime(el.currentTime || 0);
    const onMeta = () => setDuration(el.duration || 0);
    const onEnded = () => next();

    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("ended", onEnded);

    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("ended", onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = volume;
  }, [volume]);

  async function play() {
    const el = audioRef.current;
    if (!el) return;
    try {
      await el.play();
      setIsPlaying(true);
    } catch {
      // Autoplay/Browser-Policies etc.
      setIsPlaying(false);
    }
  }

  function pause() {
    const el = audioRef.current;
    if (!el) return;
    el.pause();
    setIsPlaying(false);
  }

  function toggle() {
    if (isPlaying) pause();
    else void play();
  }

  function seek(to: number) {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.min(Math.max(0, to), duration || 0);
    setCurrentTime(el.currentTime);
  }

  function prev() {
    setCurrentIndex((i) => (i - 1 + songs.length) % songs.length);
    setIsPlaying(false);
    setCurrentTime(0);
  }

  function next() {
    setCurrentIndex((i) => (i + 1) % songs.length);
    setIsPlaying(false);
    setCurrentTime(0);
  }

  if (!songs.length) {
    return (
      <div className="min-h-screen p-6">
        <Card>
          <CardHeader>
            <CardTitle>Keine Songs gefunden</CardTitle>
          </CardHeader>
          <CardContent>Lege Songs in src/data/songs.json an.</CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 p-6 md:grid-cols-[360px_1fr]">
        {/* Playlist */}
        <Card className="h-[calc(100vh-3rem)] overflow-hidden">
          <CardHeader>
            <CardTitle>Playlist</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 overflow-auto">
            {songs.map((s, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={`${s.title}-${idx}`}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setIsPlaying(false);
                    setCurrentTime(0);
                  }}
                  className={[
                    "flex w-full items-center gap-3 rounded-md border p-3 text-left transition",
                    active
                      ? "border-primary/40 bg-primary/10"
                      : "hover:bg-muted",
                  ].join(" ")}
                >
                  <img
                    src={s.thumbnailUrl}
                    alt=""
                    className="h-12 w-12 rounded-md object-cover"
                    loading="lazy"
                  />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{s.title}</div>
                    <div className="truncate text-sm text-muted-foreground">
                      {active ? "Aktuell" : "Tippen zum Abspielen"}
                    </div>
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Player */}
        <Card className="h-[calc(100vh-3rem)]">
          <CardHeader>
            <CardTitle>Player</CardTitle>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="flex items-start gap-4">
              <img
                src={currentSong.thumbnailUrl}
                alt=""
                className="h-28 w-28 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-semibold">
                  {currentSong.title}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={prev}>
                    Prev
                  </Button>
                  <Button onClick={toggle}>
                    {isPlaying ? "Pause" : "Play"}
                  </Button>
                  <Button variant="secondary" onClick={next}>
                    Next
                  </Button>
                </div>
              </div>
            </div>

            {/* Seek */}
            <div className="space-y-2">
              <input
                className="w-full accent-primary"
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={(e) => seek(Number(e.target.value))}
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Volume */}
            <div className="space-y-2">
              <div className="text-sm font-medium">Volume</div>
              <input
                className="w-full accent-primary"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
              />
            </div>

            <audio
              ref={audioRef}
              src={currentSong.songUrl}
              preload="metadata"
            />
            <div className="text-xs text-muted-foreground">
              Tipp: Wenn dein Browser das Audio nicht lädt, prüfe den
              Dropbox-Link (raw=1) und ob die Datei öffentlich geteilt ist.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
