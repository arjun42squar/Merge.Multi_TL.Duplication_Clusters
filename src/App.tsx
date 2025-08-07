import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useState } from 'react'
import { AppState } from './types'
import TeamLeadLists from './components/TeamLeadLists'
import DedupReview from './components/DedupReview'
import MergeProgress from './components/MergeProgress'
import FinalRanking from './components/FinalRanking'

function App() {
  const [appState, setAppState] = useState<AppState>({
    masterBallots: [],
    uniqueClusters: [],
    dedupLog: [],
    rankOf: {},
    seed: Date.now()
  })

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center">
                <h1 className="text-2xl font-bold text-gray-900">
                  Multi-TL Ranking Resolver
                </h1>
                <span className="ml-3 text-sm text-gray-500">
                  Turn multiple TL ranked lists into one conflict-free ranking
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route 
              path="/" 
              element={<TeamLeadLists appState={appState} setAppState={setAppState} />} 
            />
            <Route 
              path="/dedup" 
              element={<DedupReview appState={appState} setAppState={setAppState} />} 
            />
            <Route 
              path="/merge" 
              element={<MergeProgress appState={appState} setAppState={setAppState} />} 
            />
            <Route 
              path="/final" 
              element={<FinalRanking appState={appState} setAppState={setAppState} />} 
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App 