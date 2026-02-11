import { useRef, useEffect, useCallback } from "react";

interface UseSwipeSelectProps {
    isSelectionMode: boolean;
    onSet: (id: string, isSelected: boolean) => void;
}

export function useSwipeSelect({ isSelectionMode, onSet }: UseSwipeSelectProps) {
    const lastTouchedIdRef = useRef<string | null>(null);
    const isDraggingRef = useRef(false);
    const initialSelectedStateRef = useRef<boolean | null>(null); // The state we want to apply (latch)

    // Prevent scroll when touching the selection area
    useEffect(() => {
        if (!isSelectionMode) return;

        const handleTouchMove = (e: TouchEvent) => {
            if (isDraggingRef.current) {
                e.preventDefault();
            }
        };

        document.addEventListener('touchmove', handleTouchMove, { passive: false });
        // Also prevent context menu on long press which can interfere
        const handleContextMenu = (e: Event) => {
            if (isDraggingRef.current) e.preventDefault();
        };
        document.addEventListener('contextmenu', handleContextMenu);

        return () => {
            document.removeEventListener('touchmove', handleTouchMove);
            document.removeEventListener('contextmenu', handleContextMenu);
        }
    }, [isSelectionMode]);

    const handleTouchStart = useCallback((songId: string, isCurrentlySelected: boolean) => {
        if (!isSelectionMode) return;
        isDraggingRef.current = true;
        lastTouchedIdRef.current = songId;

        // Latch logic: If the item is already selected, we are entering "Deselect Mode".
        // If it is not selected, we are entering "Select Mode".
        const targetState = !isCurrentlySelected;
        initialSelectedStateRef.current = targetState;

        // Apply immediate change
        onSet(songId, targetState);
    }, [isSelectionMode, onSet]);

    const handleTouchMove = useCallback((e: React.TouchEvent) => {
        if (!isSelectionMode || !isDraggingRef.current || initialSelectedStateRef.current === null) return;

        const touch = e.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        const songRow = element?.closest('[data-song-url]');

        if (songRow) {
            const songId = songRow.getAttribute('data-song-url');
            if (songId && songId !== lastTouchedIdRef.current) {
                lastTouchedIdRef.current = songId;
                // Apply the latched state
                onSet(songId, initialSelectedStateRef.current);
            }
        }
    }, [isSelectionMode, onSet]);

    const handleTouchEnd = useCallback(() => {
        isDraggingRef.current = false;
        lastTouchedIdRef.current = null;
        initialSelectedStateRef.current = null;
    }, []);

    return {
        handleTouchStart,
        handleTouchMove,
        handleTouchEnd
    };
}
