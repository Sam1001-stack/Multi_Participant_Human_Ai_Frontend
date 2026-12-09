import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppHeader } from '@/components/common/AppHeader'
import { PhaseGate } from '@/components/common/PhaseGate'
import { StatusBanners } from '@/components/common/StatusBanners'
import { ExperimentProvider } from '@/context/ExperimentContext'
import { routes } from '@/lib/routes'
import { DiscussionPage } from '@/pages/DiscussionPage'
import { ResultsPage } from '@/pages/ResultsPage'
import { VotingPage } from '@/pages/VotingPage'
import { WaitingRoomPage } from '@/pages/WaitingRoomPage'
import { WelcomePage } from '@/pages/WelcomePage'

export function App() {
  return (
    <BrowserRouter>
      <ExperimentProvider>
        <div className="flex min-h-svh flex-col">
          <AppHeader />
          <StatusBanners />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 md:px-6">
            <PhaseGate>
              <Routes>
                <Route path={routes.welcome} element={<WelcomePage />} />
                <Route path={routes.waiting} element={<WaitingRoomPage />} />
                <Route path={routes.discussion} element={<DiscussionPage />} />
                <Route path={routes.voting} element={<VotingPage />} />
                <Route path={routes.results} element={<ResultsPage />} />
                <Route path="*" element={<Navigate to={routes.welcome} replace />} />
              </Routes>
            </PhaseGate>
          </main>
        </div>
      </ExperimentProvider>
    </BrowserRouter>
  )
}
