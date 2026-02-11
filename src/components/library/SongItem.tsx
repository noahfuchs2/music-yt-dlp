import { type Song } from "@/lib/songs";
import { Button } from "@/components/ui/button";
import { Play, MoreHorizontal, Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { usePlaylists } from "@/lib/store";
import { usePlayer } from "@/context/PlayerContext";
import { cn } from "@/lib/utils";

interface SongItemProps {
    song: Song;
    index: number;
    playlist: Song[]; // The list this song belongs to, for context
    playlistId?: string; // Optional, if we are in a playlist context
    isSelectionMode?: boolean;
    isSelected?: boolean;
    onToggleSelect?: () => void;
}

export function SongItem({
    song,
    index,
    playlist,
    playlistId,
    isSelectionMode = false,
    isSelected = false,
    onToggleSelect
}: SongItemProps) {
    const { playSong, currentSong, isPlaying } = usePlayer();
    const { playlists, addToPlaylist, removeFromPlaylist } = usePlaylists();

    const isCurrent = currentSong?.title === song.title;

    const handleClick = () => {
        if (isSelectionMode) {
            onToggleSelect?.();
        } else {
            playSong(index, playlist);
        }
    };

    return (
        <div
            className={cn(
                "group flex items-center gap-3 p-2 rounded-md transition-colors cursor-pointer w-full max-w-full select-none", // select-none helps with swipe gesture
                isSelectionMode ? (isSelected ? "bg-muted" : "hover:bg-muted/50") : "hover:bg-muted/50",
                isCurrent && !isSelectionMode && "bg-muted/30"
            )}
            onClick={handleClick}
            data-song-url={song.songUrl} // For swipe detection
        >
            {/* Selection Indicator */}
            {isSelectionMode && (
                <div className="flex-shrink-0 animate-in slide-in-from-left-2 fade-in duration-200">
                    {isSelected ? (
                        <CheckCircle2 className="h-5 w-5 text-primary fill-primary/20" />
                    ) : (
                        <Circle className="h-5 w-5 text-muted-foreground" />
                    )}
                </div>
            )}

            <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-md">
                <img
                    src={song.thumbnailUrl}
                    alt={song.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                />
                <div className={cn(
                    "absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity",
                    isSelectionMode ? "opacity-0" : "opacity-0 group-hover:opacity-100",
                    isCurrent && !isSelectionMode && "opacity-100"
                )}>
                    {isCurrent && isPlaying ? (
                        <div className="flex gap-0.5 items-end h-3">
                            <div className="w-1 bg-white animate-[music-bar_0.5s_ease-in-out_infinite]" style={{ animationDelay: '0ms' }} />
                            <div className="w-1 bg-white animate-[music-bar_0.5s_ease-in-out_infinite]" style={{ animationDelay: '100ms' }} />
                            <div className="w-1 bg-white animate-[music-bar_0.5s_ease-in-out_infinite]" style={{ animationDelay: '200ms' }} />
                        </div>
                    ) : (
                        <Play className="text-white h-5 w-5 fill-current" />
                    )}
                </div>
            </div>

            <div className="flex-1 min-w-0">
                <h4 className={cn("font-medium truncate", isCurrent && !isSelectionMode ? "text-primary" : "text-foreground")}>
                    {song.title}
                </h4>
                <p className="text-xs text-muted-foreground truncate">
                    Unknown Artist
                </p>
            </div>

            {!isSelectionMode && (
                <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Options</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => playSong(index, playlist)}>
                                <Play className="mr-2 h-4 w-4" /> Play
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                                Add to Playlist
                            </DropdownMenuLabel>
                            {playlists.length === 0 && (
                                <DropdownMenuItem disabled>No Playlists</DropdownMenuItem>
                            )}
                            {playlists.map(pl => (
                                <DropdownMenuItem key={pl.id} onClick={() => addToPlaylist(pl.id, song)}>
                                    <Plus className="mr-2 h-4 w-4" /> {pl.name}
                                </DropdownMenuItem>
                            ))}
                            {playlistId && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onClick={() => removeFromPlaylist(playlistId, index)}
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" /> Remove from Playlist
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            )}
        </div>
    );
}
