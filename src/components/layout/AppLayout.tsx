import { Sidebar } from "./Sidebar";
import { PlayerBar } from "@/components/player/PlayerBar";
import { MobileNav } from "./MobileNav";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AppLayoutProps {
    children: React.ReactNode;
    currentView: string;
    onNavigate: (view: string) => void;
}

export function AppLayout({ children, currentView, onNavigate }: AppLayoutProps) {
    return (
        <div className="flex h-screen w-full bg-background text-foreground overflow-hidden font-sans selection:bg-primary/20">
            {/* Desktop Sidebar - Hidden on mobile */}
            <div className="hidden md:block h-full">
                <Sidebar currentView={currentView} onNavigate={onNavigate} className="h-full" />
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 bg-background relative">
                <ScrollArea className="flex-1 pb-24 md:pb-24">
                    {children}
                </ScrollArea>

                {/* Player Bar */}
                <PlayerBar />

                {/* Mobile Nav - Hidden on desktop */}
                <MobileNav currentView={currentView} onNavigate={onNavigate} />
            </div>
        </div>
    );
}
