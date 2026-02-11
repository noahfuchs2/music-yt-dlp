import { usePlaylists } from "@/lib/store";
import { SongItem } from "@/components/library/SongItem";
import { Button } from "@/components/ui/button";
import { Play, Shuffle, ListChecks } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { useSelection } from "@/hooks/use-selection";
import { useRef, useEffect, useState } from "react";
import { SelectionBar } from "@/components/library/SelectionBar";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

interface PlaylistViewProps {
    playlistId: string;
}

export function PlaylistView({ playlistId }: PlaylistViewProps) {
    const { playlists, removeFromPlaylist, addToPlaylist } = usePlaylists();
    const { playSong } = usePlayer();

    const playlist = playlists.find(p => p.id === playlistId);

    if (!playlist) {
        return <div className="p-8">Playlist not found</div>;
    }

    // Selection State
    const {
        selectedIds,
        isSelectionMode,
        toggle,
        toggleSelectionMode,
        clearSelection,
        count
    } = useSelection(playlist.songs, (song) => song.songUrl);

    // Swipe selection Logic
    const lastTouchedIdRef = useRef<string | null>(null);
    const isDraggingRef = useRef(false);

    // Prevent scroll when touching the selection area
    useEffect(() => {
        if (!isSelectionMode) return;

        const handleTouchMove = (e: TouchEvent) => {
            if (isDraggingRef.current) {
                e.preventDefault();
            }
        };

        document.addEventListener('touchmove', handleTouchMove, { passive: false });
        return () => document.removeEventListener('touchmove', handleTouchMove);
    }, [isSelectionMode]);

    const handleTouchStart = (songId: string) => {
        if (!isSelectionMode) return;
        isDraggingRef.current = true;
        lastTouchedIdRef.current = songId;
        toggle(songId);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isSelectionMode || !isDraggingRef.current) return;

        const touch = e.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        const songRow = element?.closest('[data-song-url]');

        if (songRow) {
            const songId = songRow.getAttribute('data-song-url');
            if (songId && songId !== lastTouchedIdRef.current) {
                lastTouchedIdRef.current = songId;
                toggle(songId);
            }
        }
    };

    const handleTouchEnd = () => {
        isDraggingRef.current = false;
        lastTouchedIdRef.current = null;
    };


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

    // Batch Actions
    const [showAddToPlaylistDialog, setShowAddToPlaylistDialog] = useState(false);

    // In PlaylistView, "Delete" means remove from playlist
    const handleRemoveSelected = () => {
        // We need to remove all selected songs.
        // removeFromPlaylist takes an index. 
        // This is tricky because indices shift when we remove.
        // Or we might need to update store to remove by Song (or separate IDs if we had them).
        // `removeFromPlaylist(playlistId, index)`

        // Strategy: find indices of selected songs, sort descending, and remove one by one.
        const indicesToRemove = playlist.songs
            .map((song, index) => ({ song, index }))
            .filter(item => selectedIds.has(item.song.songUrl))
            .map(item => item.index)
            .sort((a, b) => b - a); // Descending order

        indicesToRemove.forEach(index => {
            removeFromPlaylist(playlistId, index);
        });

        clearSelection();
        toggleSelectionMode();
    };

    const confirmAddToPlaylist = (targetPlaylistId: string) => {
        const selectedSongs = playlist.songs.filter(s => selectedIds.has(s.songUrl));
        selectedSongs.forEach(song => {
            addToPlaylist(targetPlaylistId, song);
        });
        setShowAddToPlaylistDialog(false);
        clearSelection();
        toggleSelectionMode();
    };


    return (
        <div
            className="pb-32"
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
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
            <div className="p-6 flex items-center gap-4 justify-between">
                <div className="flex items-center gap-4">
                    <Button size="lg" className="rounded-full h-12 w-12 p-0" onClick={handlePlayAll}>
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                    </Button>
                    <Button variant="outline" size="icon" className="rounded-full" onClick={handleShuffle}>
                        <Shuffle className="h-4 w-4" />
                    </Button>
                </div>

                <Button
                    variant={isSelectionMode ? "secondary" : "ghost"}
                    onClick={toggleSelectionMode}
                >
                    {isSelectionMode ? (
                        "Done"
                    ) : (
                        <>
                            <ListChecks className="mr-2 h-4 w-4" />
                            Select
                        </>
                    )}
                </Button>
            </div>

            {/* Songs */}
            <div className="px-6 space-y-1">
                {playlist.songs.map((song, i) => {
                    const isSelected = selectedIds.has(song.songUrl);
                    return (
                        <div
                            key={`${song.title}-${i}`}
                            onTouchStart={() => handleTouchStart(song.songUrl)}
                        >
                            <SongItem
                                song={song}
                                index={i}
                                playlist={playlist.songs}
                                playlistId={playlist.id}
                                isSelectionMode={isSelectionMode}
                                isSelected={isSelected}
                                onToggleSelect={() => toggle(song.songUrl)}
                            />
                        </div>
                    );
                })}
                {playlist.songs.length === 0 && (
                    <div className="text-center py-10 text-muted-foreground">
                        This playlist is empty. Add songs from your library.
                    </div>
                )}
            </div>

            {/* Selection Bar */}
            {isSelectionMode && (
                <SelectionBar
                    selectedCount={count}
                    onClear={clearSelection}
                    onAddToPlaylist={() => setShowAddToPlaylistDialog(true)}
                    onDelete={handleRemoveSelected}
                />
            )}

            {/* Add to Playlist Dialog */}
            <Dialog open={showAddToPlaylistDialog} onOpenChange={setShowAddToPlaylistDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add to Playlist</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-2 py-4">
                        {playlists.filter(p => p.id !== playlistId).length === 0 ? ( // Don't show current playlist
                            <p className="text-muted-foreground text-center">No other playlists available.</p>
                        ) : (
                            playlists.filter(p => p.id !== playlistId).map(pl => (
                                <Button
                                    key={pl.id}
                                    variant="outline"
                                    className="justify-start"
                                    onClick={() => confirmAddToPlaylist(pl.id)}
                                >
                                    {pl.name}
                                    <span className="ml-auto text-xs text-muted-foreground">
                                        {pl.songs.length} songs
                                    </span>
                                </Button>
                            ))
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
