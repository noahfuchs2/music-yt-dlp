import { useMemo, useState } from "react";
import { SongItem } from "./SongItem";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { type Song } from "@/lib/songs";

interface LibraryViewProps {
    songs: Song[];
}

export function LibraryView({ songs }: LibraryViewProps) {
    const [search, setSearch] = useState("");

    const filteredSongs = useMemo(() => {
        if (!search) return songs;
        return songs.filter(s => s.title.toLowerCase().includes(search.toLowerCase()));
    }, [songs, search]);

    return (
        <div className="p-6 pb-32">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Library</h1>
                    <p className="text-muted-foreground mt-1">{songs.length} songs</p>
                </div>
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
                {filteredSongs.map((song, i) => (
                    <SongItem key={`${song.title}-${i}`} song={song} index={i} playlist={filteredSongs} />
                ))}
                {filteredSongs.length === 0 && (
                    <div className="text-center py-10 text-muted-foreground">
                        No songs found.
                    </div>
                )}
            </div>
        </div>
    );
}
