import { usePlayer } from "@/context/PlayerContext";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Volume2,
    Repeat,
    Shuffle,
    Maximize2
} from "lucide-react";

function formatTime(seconds: number) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
}

export function PlayerBar() {
    const {
        currentSong,
        isPlaying,
        toggle,
        next,
        prev,
        currentTime,
        duration,
        seek,
        volume,
        setVolume,
    } = usePlayer();

    if (!currentSong) return null;

    return (
        <div className="fixed bottom-0 left-0 right-0 h-24 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t flex items-center px-6 z-50 transition-all duration-300">
            {/* Left: Info */}
            <div className="flex items-center gap-4 w-1/3 min-w-0">
                <div className="relative group overflow-hidden rounded-md shadow-lg">
                    <img
                        src={currentSong.thumbnailUrl}
                        className="h-14 w-14 object-cover transition-transform group-hover:scale-105"
                        alt="cover"
                    />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm truncate hover:underline cursor-pointer">
                        {currentSong.title}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                        Musik App • {formatTime(duration)}
                    </div>
                </div>
            </div>

            {/* Center: Controls */}
            <div className="flex flex-col items-center w-1/3 gap-2">
                <div className="flex items-center gap-6">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-foreground h-8 w-8"
                        disabled // TODO: Implement Shuffle
                    >
                        <Shuffle className="h-4 w-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={prev}
                        className="text-foreground hover:text-primary transition-colors"
                    >
                        <SkipBack className="h-5 w-5 fill-current" />
                    </Button>

                    <Button
                        size="icon"
                        onClick={toggle}
                        className="h-10 w-10 rounded-full bg-primary text-primary-foreground shadow-md hover:scale-105 transition-all"
                    >
                        {isPlaying ? (
                            <Pause className="h-5 w-5 fill-current" />
                        ) : (
                            <Play className="h-5 w-5 fill-current ml-0.5" />
                        )}
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={next}
                        className="text-foreground hover:text-primary transition-colors"
                    >
                        <SkipForward className="h-5 w-5 fill-current" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-foreground h-8 w-8"
                        disabled // TODO: Implement Loop
                    >
                        <Repeat className="h-4 w-4" />
                    </Button>
                </div>

                <div className="w-full max-w-md flex items-center gap-2 text-xs text-muted-foreground font-medium">
                    <span className="w-10 text-right">{formatTime(currentTime)}</span>
                    <Slider
                        value={[Math.min(currentTime, duration || 0)]}
                        max={duration || 100}
                        step={1}
                        onValueChange={([val]) => seek(val)}
                        className="flex-1 cursor-pointer"
                    />
                    <span className="w-10 text-left">{formatTime(duration)}</span>
                </div>
            </div>

            {/* Right: Volume */}
            <div className="flex items-center justify-end w-1/3 gap-4">
                <div className="flex items-center gap-3 w-32 group">
                    <Volume2 className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                    <Slider
                        value={[volume]}
                        max={1}
                        step={0.01}
                        onValueChange={([v]) => setVolume(v)}
                        className="flex-1"
                    />
                </div>
                <Button variant="ghost" size="icon" className="text-muted-foreground">
                    <Maximize2 className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
