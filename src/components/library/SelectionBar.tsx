import { Button } from "@/components/ui/button";
import { Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectionBarProps {
    selectedCount: number;
    onClear: () => void;
    onAddToPlaylist: () => void;
    onDelete?: () => void;
    className?: string;
}

export function SelectionBar({
    selectedCount,
    onClear,
    onAddToPlaylist,
    onDelete,
    className
}: SelectionBarProps) {
    if (selectedCount === 0) return null;

    return (
        <div className={cn(
            "fixed bottom-20 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md z-50",
            "bg-background/80 backdrop-blur-lg border shadow-lg rounded-xl p-3",
            "flex items-center justify-between gap-4 animate-in slide-in-from-bottom-10 fade-in duration-300",
            className
        )}>
            <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={onClear} className="rounded-full h-8 w-8">
                    <X className="h-4 w-4" />
                </Button>
                <span className="font-medium text-sm">
                    {selectedCount} selected
                </span>
            </div>

            <div className="flex items-center gap-2">
                <Button size="sm" onClick={onAddToPlaylist} className="rounded-full">
                    <Plus className="h-4 w-4 mr-1.5" />
                    Add
                </Button>
                {onDelete && (
                    <Button
                        size="sm"
                        variant="destructive"
                        onClick={onDelete}
                        className="rounded-full"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}
