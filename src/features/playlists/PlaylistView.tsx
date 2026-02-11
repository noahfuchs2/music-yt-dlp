import { usePlaylists } from "@/lib/store";
import { SongItem } from "@/components/library/SongItem";
import { Button } from "@/components/ui/button";
import { Play, Shuffle } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";

interface PlaylistViewProps {
    playlistId: string;
}

export function PlaylistView({ playlistId }: PlaylistViewProps) {
    const { playlists } = usePlaylists();
    const { playSong } = usePlayer();

    const playlist = playlists.find(p => p.id === playlistId);

    if (!playlist) {
        return <div className="p-8">Playlist not found</div>;
    }

    const handlePlayAll = () => {
        if (playlist.songs.length > 0) {
            playSong(0, playlist.songs);
        }
    };

    const handleShuffle = () => {
        if (playlist.songs.length > 0) {
            const shuffled = [...playlist.songs].sort(() => Math.random() - 0.5);
            playSong(0, shuffled);
        }
    }

    return (
        <div className="pb-32">
            {/* Header */}
            <div className="bg-gradient-to-b from-muted to-background p-8 pt-10 flex flex-col md:flex-row items-end gap-6 border-b">
                <div className="h-40 w-40 shadow-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center rounded-lg">
                    <span className="text-4xl">🎵</span>
                </div>
                <div className="flex-1 space-y-2">
                    <div className="text-sm font-medium uppercase text-muted-foreground">Playlist</div>
                    <h1 className="text-4xl md:text-6xl font-bold tracking-tight">{playlist.name}</h1>
                    <div className="text-muted-foreground text-sm flex items-center gap-2 mt-2">
                        <span>{playlist.songs.length} songs</span>
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="p-6 flex items-center gap-4">
                <Button size="lg" className="rounded-full h-12 w-12 p-0" onClick={handlePlayAll}>
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                </Button>
                <Button variant="outline" size="icon" className="rounded-full" onClick={handleShuffle}>
                    <Shuffle className="h-4 w-4" />
                </Button>
            </div>

            {/* Songs */}
            <div className="px-6 space-y-1">
                {playlist.songs.map((song, i) => (
                    <SongItem key={`${song.title}-${i}`} song={song} index={i} playlist={playlist.songs} playlistId={playlist.id} />
                ))}
                {playlist.songs.length === 0 && (
                    <div className="text-center py-10 text-muted-foreground">
                        This playlist is empty. Add songs from your library.
                    </div>
                )}
            </div>
        </div>
    );
}
