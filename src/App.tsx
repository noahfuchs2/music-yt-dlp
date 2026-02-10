import { useEffect, useRef, useState, useMemo } from "react";
import { loadSongs, type Song } from "@/lib/songs";
import { usePlaylists } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  ListMusic,
  Plus,
  MoreHorizontal,
  Music2,
  Search,
  Library,
} from "lucide-react";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function App() {
  // --- Data & State ---
  const allSongs = useMemo(() => loadSongs(), []);
  const { playlists, createPlaylist, addToPlaylist } = usePlaylists();

  // Navigation: 'library' | 'playlist:<id>'
  const [currentView, setCurrentView] = useState<string>("library");

  // Player Queue
  const [queue, setQueue] = useState<Song[]>(allSongs);
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentSong = queue[currentIndex];

  // Audio State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // --- Audio Effects ---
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
  }, [currentIndex, queue]); // Re-bind when queue/index changes

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    // Wenn View wechselt, zeigen wir die Songs der View an
    // (Achtung: Queue ändern wir erst, wenn ein Song geklickt wird,
    // damit die Musik nicht stoppt nur beim Navigieren)
  }, [currentView]);

  // --- Controls ---
  const playSong = (index: number, newQueue: Song[]) => {
    setQueue(newQueue);
    setCurrentIndex(index);
    setIsPlaying(true);
    // Audio needs a tick to load new src
    setTimeout(() => audioRef.current?.play(), 10);
  };

  const toggle = () => {
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      audioRef.current?.play();
      setIsPlaying(true);
    }
  };

  const next = () => {
    setCurrentIndex((i) => (i + 1) % queue.length);
  };
  const prev = () => {
    setCurrentIndex((i) => (i - 1 + queue.length) % queue.length);
  };
  const seek = (val: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setCurrentTime(val);
    }
  };

  const handleCreatePlaylist = () => {
    if (!newPlaylistName.trim()) return;
    createPlaylist(newPlaylistName);
    setNewPlaylistName("");
    setIsDialogOpen(false);
  };

  // --- Derived Data for View ---
  const displayedSongs = useMemo(() => {
    if (currentView === "library") return allSongs;
    if (currentView.startsWith("playlist:")) {
      const id = currentView.split(":")[1];
      return playlists.find((p) => p.id === id)?.songs || [];
    }
    return [];
  }, [currentView, allSongs, playlists]);

  const activePlaylistName = useMemo(() => {
    if (currentView === "library") return "Mediathek";
    const id = currentView.split(":")[1];
    return playlists.find((p) => p.id === id)?.name || "Unbekannt";
  }, [currentView, playlists]);

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden font-sans selection:bg-red-500/20">
      {/* --- SIDEBAR --- */}
      <div className="w-64 flex-shrink-0 border-r bg-muted/30 flex flex-col">
        <div className="p-6 pb-2">
          <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
            <Music2 className="h-6 w-6 text-red-500" />
            <span>Music App</span>
          </div>
        </div>

        <div className="px-4 py-4 space-y-1">
          <Button
            variant={currentView === "library" ? "secondary" : "ghost"}
            className="w-full justify-start font-medium"
            onClick={() => setCurrentView("library")}
          >
            <Library className="mr-2 h-4 w-4" />
            Alle Songs
          </Button>
        </div>

        <div className="px-6 pt-4 pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Playlists
        </div>

        <div className="flex-1 overflow-auto px-4 space-y-1">
          {playlists.map((pl) => (
            <Button
              key={pl.id}
              variant={
                currentView === `playlist:${pl.id}` ? "secondary" : "ghost"
              }
              className="w-full justify-start truncate"
              onClick={() => setCurrentView(`playlist:${pl.id}`)}
            >
              <ListMusic className="mr-2 h-4 w-4 opacity-70" />
              {pl.name}
            </Button>
          ))}
        </div>

        <div className="p-4 border-t">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-muted-foreground hover:text-foreground"
              >
                <Plus className="mr-2 h-4 w-4" />
                Neue Playlist
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Playlist erstellen</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid items-center gap-4">
                  <Label htmlFor="name" className="text-left">
                    Name
                  </Label>
                  <Input
                    id="name"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="Meine Hits 2026"
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleCreatePlaylist()
                    }
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreatePlaylist}>Erstellen</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <div className="flex-1 flex flex-col min-w-0 bg-background">
        <div className="flex items-center justify-between px-8 py-6 border-b">
          <h1 className="text-3xl font-bold tracking-tight">
            {activePlaylistName}
          </h1>
          <div className="relative w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen"
              className="pl-8 bg-muted/40 border-none focus-visible:ring-1"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {displayedSongs.length === 0 ? (
            <div className="text-center text-muted-foreground mt-20">
              Keine Songs in dieser Ansicht.
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-muted-foreground border-b">
                <tr>
                  <th className="pb-3 pl-2 w-12">#</th>
                  <th className="pb-3">Titel</th>
                  <th className="pb-3 w-12"></th>
                </tr>
              </thead>
              <tbody>
                {displayedSongs.map((song, i) => {
                  // Ist dieser Song gerade der abgespielte in der globalen Queue?
                  const isCurrent = currentSong?.title === song.title; // Simple check
                  return (
                    <tr
                      key={`${song.title}-${i}`}
                      className="group hover:bg-muted/50 transition-colors border-b border-muted/20 last:border-0"
                    >
                      <td className="py-3 pl-2 font-medium text-muted-foreground w-12">
                        {isCurrent && isPlaying ? (
                          <span className="text-red-500 animate-pulse">▶</span>
                        ) : (
                          <span className="group-hover:hidden">{i + 1}</span>
                        )}
                        <button
                          onClick={() => playSong(i, displayedSongs)}
                          className="hidden group-hover:block text-foreground hover:text-red-500"
                        >
                          <Play className="h-3 w-3 fill-current" />
                        </button>
                      </td>
                      <td className="py-3 font-medium text-foreground">
                        <div className="flex items-center gap-3">
                          <img
                            src={song.thumbnailUrl}
                            className="h-10 w-10 rounded shadow-sm object-cover"
                            loading="lazy"
                          />
                          <span className={isCurrent ? "text-red-500" : ""}>
                            {song.title}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Optionen</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => playSong(i, displayedSongs)}
                            >
                              Abspielen
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                              Zu Playlist hinzufügen
                            </DropdownMenuLabel>
                            {playlists.length === 0 && (
                              <DropdownMenuItem disabled className="text-xs">
                                Keine Playlists
                              </DropdownMenuItem>
                            )}
                            {playlists.map((pl) => (
                              <DropdownMenuItem
                                key={pl.id}
                                onClick={() => addToPlaylist(pl.id, song)}
                              >
                                {pl.name}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* --- PLAYER BAR --- */}
      <div className="fixed bottom-0 left-0 right-0 h-20 bg-background/80 backdrop-blur-md border-t flex items-center px-6 z-50">
        {/* Left: Info */}
        <div className="flex items-center gap-4 w-1/3">
          {currentSong && (
            <>
              <img
                src={currentSong.thumbnailUrl}
                className="h-12 w-12 rounded shadow-md object-cover bg-muted"
                alt="cover"
              />
              <div className="min-w-0">
                <div className="font-semibold text-sm truncate pr-4">
                  {currentSong.title}
                </div>
                <div className="text-xs text-muted-foreground">Musik App</div>
              </div>
            </>
          )}
        </div>

        {/* Center: Controls */}
        <div className="flex flex-col items-center w-1/3 gap-1">
          <div className="flex items-center gap-6">
            <Button
              variant="ghost"
              size="icon"
              onClick={prev}
              className="text-muted-foreground hover:text-foreground"
            >
              <SkipBack className="h-5 w-5 fill-current" />
            </Button>
            <Button
              size="icon"
              onClick={toggle}
              className="h-10 w-10 rounded-full bg-foreground text-background hover:bg-foreground/90 hover:scale-105 transition-transform"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current ml-0.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={next}
              className="text-muted-foreground hover:text-foreground"
            >
              <SkipForward className="h-5 w-5 fill-current" />
            </Button>
          </div>
          <div className="w-full max-w-md flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-8 text-right">{formatTime(currentTime)}</span>
            <Slider
              value={[Math.min(currentTime, duration || 0)]}
              max={duration || 100}
              step={1}
              onValueChange={([val]) => seek(val)}
              className="flex-1"
            />
            <span className="w-8">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: Volume */}
        <div className="flex items-center justify-end w-1/3 gap-3">
          <Volume2 className="h-4 w-4 text-muted-foreground" />
          <Slider
            value={[volume]}
            max={1}
            step={0.01}
            onValueChange={([v]) => setVolume(v)}
            className="w-24"
          />
        </div>

        {/* Audio Element Hidden */}
        <audio ref={audioRef} src={currentSong?.songUrl} preload="auto" />
      </div>

      {/* Spacer for content behind fixed player */}
      <div className="h-20" />
    </div>
  );
}
