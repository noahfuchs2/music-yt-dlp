import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { type Song } from "@/lib/songs";

interface PlayerContextType {
    audioRef: React.RefObject<HTMLAudioElement | null>;
    isPlaying: boolean;
    toggle: () => void;
    playSong: (index: number, newQueue: Song[]) => void;
    next: () => void;
    prev: () => void;
    seek: (val: number) => void;
    currentTime: number;
    duration: number;
    volume: number;
    setVolume: (val: number) => void;
    queue: Song[];
    currentIndex: number;
    currentSong: Song | undefined;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(0.8);
    const [queue, setQueue] = useState<Song[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    const currentSong = queue[currentIndex];

    useEffect(() => {
        const el = audioRef.current;
        if (!el) return;

        const onTime = () => setCurrentTime(el.currentTime || 0);
        const onMeta = () => setDuration(el.duration || 0);
        const onEnded = () => next();

        el.addEventListener("timeupdate", onTime);
        el.addEventListener("loadedmetadata", onMeta);
        el.addEventListener("ended", onEnded);

        return () => {
            el.removeEventListener("timeupdate", onTime);
            el.removeEventListener("loadedmetadata", onMeta);
            el.removeEventListener("ended", onEnded);
        };
    }, [currentIndex, queue]);

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = volume;
        }
    }, [volume]);

    // Handle song changes -> autoplay
    useEffect(() => {
        if (currentSong && isPlaying && audioRef.current) {
            // Small timeout to allow src to update if it hasn't already
            // But actually React updates the DOM ref src, then this effect runs.
            // We can try playing immediately.
            audioRef.current.play().catch(e => console.error("Play error:", e));
        } else if (!currentSong && audioRef.current) {
            audioRef.current.pause();
            setIsPlaying(false);
        }
    }, [currentIndex, queue, currentSong]); // Depend on currentIndex/Queue change, NOT isPlaying to avoid loops

    const playSong = (index: number, newQueue: Song[]) => {
        setQueue(newQueue);
        setCurrentIndex(index);
        setIsPlaying(true);
        // The effect above will handle the actual .play() call when currentSong changes
    };

    const toggle = () => {
        if (isPlaying) {
            audioRef.current?.pause();
            setIsPlaying(false);
        } else {
            audioRef.current?.play().catch(e => console.error("Play error:", e));
            setIsPlaying(true);
        }
    };

    const next = () => {
        if (queue.length === 0) return;
        setCurrentIndex((i) => (i + 1) % queue.length);
        setIsPlaying(true);
    };

    const prev = () => {
        if (queue.length === 0) return;
        setCurrentIndex((i) => (i - 1 + queue.length) % queue.length);
        setIsPlaying(true);
    };

    const seek = (val: number) => {
        if (audioRef.current) {
            audioRef.current.currentTime = val;
            setCurrentTime(val);
        }
    };

    return (
        <PlayerContext.Provider
            value={{
                audioRef,
                isPlaying,
                toggle,
                playSong,
                next,
                prev,
                seek,
                currentTime,
                duration,
                volume,
                setVolume,
                queue,
                currentIndex,
                currentSong,
            }}
        >
            {children}
            <audio ref={audioRef} src={currentSong?.songUrl} preload="auto" />
        </PlayerContext.Provider>
    );
}

export function usePlayer() {
    const ctx = useContext(PlayerContext);
    if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
    return ctx;
}
