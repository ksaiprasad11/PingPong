import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Agentation } from 'agentation';
import { Sidebar } from '@/components/Sidebar';
import { ConnectModal } from '@/components/ConnectModal';
import { HomePage } from '@/pages/HomePage';
import { ConnectionsStatusPage } from '@/pages/ConnectionsStatusPage';
import { RepoStructurePage } from '@/pages/RepoStructurePage';
import { HumanHistoryPage } from '@/pages/HumanHistoryPage';
import { WisprHistoryPage } from '@/pages/WisprHistoryPage';
import { ProfileTeamPage } from '@/pages/ProfileTeamPage';
import { api } from '@/lib/api';
import { TeamMember } from '@/types';

export function App() {
  const [activeProblemsCount, setActiveProblemsCount] = useState(2);
  const [connectOpen, setConnectOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<TeamMember | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const refreshStatus = useCallback(() => {
    api
      .getStatus()
      .then((res) => {
        setActiveProblemsCount(res.activeCount);
      })
      .catch(() => {});
  }, []);

  const refreshTeam = useCallback(() => {
    api
      .getTeam()
      .then((res) => {
        setCurrentUser(res.currentUser);
        setTeamMembers(res.members);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshStatus();
    refreshTeam();
  }, [refreshStatus, refreshTeam]);

  return (
    <BrowserRouter>
      <div className="h-screen w-screen overflow-hidden p-3 sm:p-4">
        <div className="flex h-full w-full overflow-hidden rounded-[28px] glass-shell p-3.5 gap-4">
          <Sidebar
            activeProblemsCount={activeProblemsCount}
            currentUserInitials={currentUser?.avatarInitials}
            currentUserName={currentUser?.name}
            currentUserStatus={currentUser?.status}
          />

          <main className="min-w-0 flex-1 overflow-hidden">
            <Routes>
              <Route
                path="/"
                element={
                  <HomePage
                    activeProblemsCount={activeProblemsCount}
                    onOpenConnect={() => setConnectOpen(true)}
                  />
                }
              />
              <Route
                path="/connections"
                element={<ConnectionsStatusPage onStatusChanged={refreshStatus} />}
              />
              <Route path="/structure" element={<RepoStructurePage />} />
              <Route path="/history/human" element={<HumanHistoryPage />} />
              <Route path="/history/wispr" element={<WisprHistoryPage />} />
              <Route
                path="/profile"
                element={
                  <ProfileTeamPage
                    currentUser={currentUser}
                    members={teamMembers}
                    onRefreshTeam={refreshTeam}
                  />
                }
              />
            </Routes>
          </main>

          <ConnectModal
            open={connectOpen}
            onOpenChange={setConnectOpen}
            onConnected={refreshStatus}
          />
          {import.meta.env.DEV && <Agentation />}
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
