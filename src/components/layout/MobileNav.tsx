import { Library, ListMusic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MobileNavProps {
    currentView: string;
    onNavigate: (view: string) => void;
    className?: string;
}

export function MobileNav({ currentView, onNavigate, className }: MobileNavProps) {
    return (
        <div className={cn("fixed bottom-0 left-0 right-0 h-16 bg-background border-t flex items-center justify-around px-4 z-40 md:hidden pb-safe", className)}>
            <Button
                variant="ghost"
                size="icon"
                className={cn("flex flex-col items-center gap-1 h-auto py-2", currentView === 'library' && "text-primary")}
                onClick={() => onNavigate('library')}
            >
                <Library className="h-5 w-5" />
                <span className="text-[10px] font-medium">Library</span>
            </Button>
            <Button
                variant="ghost"
                size="icon"
                className={cn("flex flex-col items-center gap-1 h-auto py-2", currentView === 'playlists' && "text-primary")}
                onClick={() => onNavigate('playlists')}
            >
                <ListMusic className="h-5 w-5" />
                <span className="text-[10px] font-medium">Playlists</span>
            </Button>
            <Button
                variant="ghost"
                size="icon"
                className={cn("flex flex-col items-center gap-1 h-auto py-2", currentView === 'queue' && "text-primary")}
                onClick={() => onNavigate('queue')}
            >
                <ListMusic className="h-5 w-5 rotate-180" />{/* Reusing ListMusic but maybe distinct icon */}
                <span className="text-[10px] font-medium">Up Next</span>
            </Button>
        </div>
    );
}
