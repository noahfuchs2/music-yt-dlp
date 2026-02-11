import { usePlayer } from "@/context/PlayerContext";
import { SongItem } from "./SongItem";

export function QueueView() {
    const { queue } = usePlayer();

    // We can't actually clear queue from here without exposing a method in context
    // For now just display

    return (
        <div className="p-6 pb-32">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Up Next</h1>
                    <p className="text-muted-foreground mt-1">{queue.length} songs in queue</p>
                </div>
            </div>

            <div className="space-y-1">
                {queue.map((song, i) => (
                    <SongItem key={`${song.title}-${i}`} song={song} index={i} playlist={queue} />
                ))}
                {queue.length === 0 && (
                    <div className="text-center py-10 text-muted-foreground">
                        Queue is empty. Play some music!
                    </div>
                )}
            </div>
        </div>
    );
}
