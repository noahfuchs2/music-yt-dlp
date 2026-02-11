import { useMemo, useState } from "react";
import { SongItem } from "./SongItem";
import { Input } from "@/components/ui/input";
import { Search, ListChecks } from "lucide-react";
import { type Song } from "@/lib/songs";
import { useSelection } from "@/hooks/use-selection";
import { useSwipeSelect } from "@/hooks/use-swipe-select";
import { Button } from "@/components/ui/button";
import { SelectionBar } from "./SelectionBar";
import { usePlaylists } from "@/lib/store";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

interface LibraryViewProps {
    songs: Song[];
}

export function LibraryView({ songs }: LibraryViewProps) {
    const [search, setSearch] = useState("");
    const { playlists, addToPlaylist } = usePlaylists();

    // Selection state
    const {
        selectedIds,
        isSelectionMode,
        toggle,
        toggleSelectionMode,
        clearSelection,
        count,
        set
    } = useSelection(songs, (song) => song.songUrl);

    // Filtered songs
    const filteredSongs = useMemo(() => {
        if (!search) return songs;
        return songs.filter(s => s.title.toLowerCase().includes(search.toLowerCase()));
    }, [songs, search]);

    // Swipe selection Logic
    const { handleTouchStart, handleTouchMove, handleTouchEnd } = useSwipeSelect({
        isSelectionMode,
        onSet: set
    });

    // Batch Action Handlers
    const [showPlaylistDialog, setShowPlaylistDialog] = useState(false);

    const handleAddToPlaylist = () => {
        setShowPlaylistDialog(true);
    };

    const confirmAddToPlaylist = (playlistId: string) => {
        // Find all selected songs
        const selectedSongs = songs.filter(s => selectedIds.has(s.songUrl));
        selectedSongs.forEach(song => {
            addToPlaylist(playlistId, song);
        });
        setShowPlaylistDialog(false);
        clearSelection();
        toggleSelectionMode(); // Exit selection mode
    };

    return (
        <div
            className="p-6 pb-32"
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Library</h1>
                    <p className="text-muted-foreground mt-1">{songs.length} songs</p>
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

            <div className="relative mb-6">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search songs..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-muted/40 border-none h-10"
                />
            </div>

            <div className="space-y-1">
                {filteredSongs.map((song, i) => {
                    const isSelected = selectedIds.has(song.songUrl);
                    return (
                        <div
                            key={`${song.title}-${i}`}
                            onTouchStart={() => handleTouchStart(song.songUrl, isSelected)}
                        >
                            <SongItem
                                song={song}
                                index={i}
                                playlist={filteredSongs}
                                isSelectionMode={isSelectionMode}
                                isSelected={isSelected}
                                onToggleSelect={() => toggle(song.songUrl)}
                            />
                        </div>
                    );
                })}
                {filteredSongs.length === 0 && (
                    <div className="text-center py-10 text-muted-foreground">
                        No songs found.
                    </div>
                )}
            </div>

            {/* Selection Bar */}
            {isSelectionMode && (
                <SelectionBar
                    selectedCount={count}
                    onClear={clearSelection}
                    onAddToPlaylist={handleAddToPlaylist}
                />
            )}

            {/* Playlist Selection Dialog */}
            <Dialog open={showPlaylistDialog} onOpenChange={setShowPlaylistDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add to Playlist</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-2 py-4">
                        {playlists.length === 0 ? (
                            <p className="text-muted-foreground text-center">No playlists created yet.</p>
                        ) : (
                            playlists.map(pl => (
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
