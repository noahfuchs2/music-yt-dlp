import { useState, useCallback } from "react";

export function useSelection<T>(items: T[], itemIdKey: keyof T | ((item: T) => string) = "id" as any) {
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isSelectionMode, setIsSelectionMode] = useState(false);

    const getId = useCallback((item: T): string => {
        if (typeof itemIdKey === "function") {
            return itemIdKey(item);
        }
        return String(item[itemIdKey]);
    }, [itemIdKey]);

    const toggle = useCallback((id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, []);

    const set = useCallback((id: string, isSelected: boolean) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (isSelected) {
                next.add(id);
            } else {
                next.delete(id);
            }
            return next;
        });
    }, []);

    const toggleSelectionMode = useCallback(() => {
        setIsSelectionMode(prev => {
            if (prev) {
                // Exiting selection mode clears selection
                setSelectedIds(new Set());
                return false;
            }
            return true;
        });
    }, []);

    const selectAll = useCallback(() => {
        const allIds = new Set(items.map(getId));
        setSelectedIds(allIds);
    }, [items, getId]);

    const clearSelection = useCallback(() => {
        setSelectedIds(new Set());
    }, []);

    // For swipe selection
    const selectRange = useCallback((ids: string[], shouldSelect: boolean) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            ids.forEach(id => {
                if (shouldSelect) {
                    next.add(id);
                } else {
                    next.delete(id);
                }
            });
            return next;
        });
    }, []);

    const setSelection = useCallback((ids: string[]) => {
        setSelectedIds(new Set(ids));
    }, []);

    return {
        selectedIds,
        isSelectionMode,
        toggle,
        toggleSelectionMode,
        selectAll,
        clearSelection,
        selectRange,
        setSelection, // Expose direct setter if needed
        set,
        count: selectedIds.size
    };
}
