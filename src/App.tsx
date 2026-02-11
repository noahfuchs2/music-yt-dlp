import { useState, useMemo } from "react";
import { loadSongs } from "@/lib/songs";
import { PlayerProvider } from "@/context/PlayerContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { LibraryView } from "@/components/library/LibraryView";
import { QueueView } from "@/components/library/QueueView";
import { PlaylistView } from "@/features/playlists/PlaylistView";
import { AllPlaylistsView } from "@/features/playlists/AllPlaylistsView";

export default function App() {
  // Navigation State
  const [currentView, setCurrentView] = useState<string>("library");

  // Data
  const allSongs = useMemo(() => loadSongs(), []);

  // View Routing
  const renderView = () => {
    if (currentView === "library") {
      return <LibraryView songs={allSongs} />;
    }
    if (currentView.startsWith("playlist:")) {
      const playlistId = currentView.split(":")[1];
      return <PlaylistView playlistId={playlistId} />;
    }
    if (currentView === "queue") {
      return <QueueView />;
    }
    if (currentView === "playlists") {
      return <AllPlaylistsView onNavigate={setCurrentView} />;
    }
    return <LibraryView songs={allSongs} />;
  };

  return (
    <PlayerProvider>
      <AppLayout currentView={currentView} onNavigate={setCurrentView}>
        {renderView()}
      </AppLayout>
    </PlayerProvider>
  );
}
