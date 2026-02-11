import { usePlaylists } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { ListMusic, Plus } from "lucide-react";
import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AllPlaylistsViewProps {
    onNavigate: (view: string) => void;
}

export function AllPlaylistsView({ onNavigate }: AllPlaylistsViewProps) {
    const { playlists, createPlaylist } = usePlaylists();
    const [newPlaylistName, setNewPlaylistName] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleCreatePlaylist = () => {
        if (!newPlaylistName.trim()) return;
        createPlaylist(newPlaylistName);
        setNewPlaylistName("");
        setIsDialogOpen(false);
    };

    return (
        <div className="p-6 pb-32">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Your Playlists</h1>
                    <p className="text-muted-foreground mt-1">{playlists.length} playlists</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button size="icon" className="rounded-full h-8 w-8">
                            <Plus className="h-4 w-4" />
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Create Playlist</DialogTitle>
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
                                    placeholder="My Awesome Playlist"
                                    onKeyDown={(e) =>
                                        e.key === "Enter" && handleCreatePlaylist()
                                    }
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleCreatePlaylist}>Create</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {playlists.map((pl) => (
                    <div
                        key={pl.id}
                        className="group relative aspect-square bg-muted/40 rounded-lg border flex flex-col items-center justify-center hover:bg-muted/60 transition-colors cursor-pointer"
                        onClick={() => onNavigate(`playlist:${pl.id}`)}
                    >
                        <ListMusic className="h-10 w-10 text-muted-foreground mb-2" />
                        <span className="font-semibold px-2 text-center truncate w-full">{pl.name}</span>
                        <span className="text-xs text-muted-foreground">{pl.songs.length} songs</span>
                    </div>
                ))}

                {playlists.length === 0 && (
                    <div className="col-span-full py-10 text-center text-muted-foreground">
                        You don't have any playlists yet.
                    </div>
                )}
            </div>
        </div>
    );
}
