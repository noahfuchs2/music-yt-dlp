import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePlaylists } from "@/lib/store";
import {
    Library,
    ListMusic,
    Music2,
    Plus,
    MoreHorizontal,
} from "lucide-react";
import { useState } from "react";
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
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SidebarProps {
    currentView: string;
    onNavigate: (view: string) => void;
    className?: string;
}

export function Sidebar({ currentView, onNavigate, className }: SidebarProps) {
    const { playlists, createPlaylist, deletePlaylist } = usePlaylists();
    const [newPlaylistName, setNewPlaylistName] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleCreatePlaylist = () => {
        if (!newPlaylistName.trim()) return;
        createPlaylist(newPlaylistName);
        setNewPlaylistName("");
        setIsDialogOpen(false);
    };

    return (
        <div className={cn("pb-12 w-64 flex-shrink-0 border-r bg-sidebar", className)}>
            <div className="space-y-4 py-4">
                <div className="px-4 py-2">
                    <h2 className="mb-2 px-2 text-lg font-semibold tracking-tight flex items-center gap-2">
                        <Music2 className="h-6 w-6 text-primary" />
                        Music App
                    </h2>
                    <div className="space-y-1">
                        <Button
                            variant={currentView === "library" ? "secondary" : "ghost"}
                            className="w-full justify-start"
                            onClick={() => onNavigate("library")}
                        >
                            <Library className="mr-2 h-4 w-4" />
                            Mediathek
                        </Button>
                        <Button
                            variant={currentView === "queue" ? "secondary" : "ghost"}
                            className="w-full justify-start"
                            onClick={() => onNavigate("queue")}
                        >
                            <ListMusic className="mr-2 h-4 w-4" />
                            Up Next
                        </Button>
                    </div>
                </div>
                <div className="py-2">
                    <div className="flex items-center justify-between px-6 mb-2">
                        <h2 className="text-lg font-semibold tracking-tight">
                            Playlists
                        </h2>
                        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-5 w-5 hover:bg-transparent">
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

                    <ScrollArea className="h-[300px] px-2 py-2">
                        <div className="space-y-1 p-2">
                            {playlists.map((pl) => (
                                <div key={pl.id} className="group relative">
                                    <Button
                                        variant={
                                            currentView === `playlist:${pl.id}` ? "secondary" : "ghost"
                                        }
                                        className="w-full justify-start font-normal truncate pr-8"
                                        onClick={() => onNavigate(`playlist:${pl.id}`)}
                                    >
                                        <ListMusic className="mr-2 h-4 w-4" />
                                        {pl.name}
                                    </Button>
                                    <div className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-6 w-6">
                                                    <MoreHorizontal className="h-3 w-3" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => onNavigate(`playlist:${pl.id}`)}>
                                                    Open
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                {/* TODO: Implement Rename */}
                                                <DropdownMenuItem disabled>
                                                    Rename
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    className="text-destructive focus:text-destructive"
                                                    onClick={() => deletePlaylist(pl.id)}
                                                >
                                                    Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </div>
            </div>
        </div>
    );
}

