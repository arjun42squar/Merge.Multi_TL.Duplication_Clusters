import { useNavigate } from 'react-router-dom'
import { CheckCircle, AlertCircle, ArrowRight } from 'lucide-react'
import { AppState, DedupLog, Cluster } from '../types'
import { cn } from '../utils/cn'

interface DedupReviewProps {
  appState: AppState
  setAppState: (state: AppState) => void
}

export default function DedupReview({ appState, setAppState }: DedupReviewProps) {
  const navigate = useNavigate()

  // Process the actual imported data to find duplicates and create dedup log
  const getDuplicateEmployees = () => {
    const employeeCounts = new Map<string, number>()
    appState.masterBallots.forEach(ballot => {
      ballot.entries.forEach(entry => {
        employeeCounts.set(entry.employeeId, (employeeCounts.get(entry.employeeId) || 0) + 1)
      })
    })
    return Array.from(employeeCounts.entries())
      .filter(([_, count]) => count > 1)
      .map(([employeeId]) => employeeId)
  }

  const getEmployeeRanks = (employeeId: string) => {
    const ranks: Record<string, number> = {}
    appState.masterBallots.forEach(ballot => {
      const entry = ballot.entries.find(e => e.employeeId === employeeId)
      if (entry) {
        ranks[ballot.tlId] = entry.rank
      }
    })
    return ranks
  }

  const getBestRankForEmployee = (employeeId: string) => {
    const ranks = getEmployeeRanks(employeeId)
    if (Object.keys(ranks).length === 0) return null
    
    const minRank = Math.min(...Object.values(ranks))
    const bestTls = Object.entries(ranks)
      .filter(([_, rank]) => rank === minRank)
      .map(([tlId, _]) => tlId)
    
    return { tlId: bestTls[0], rank: minRank, tieBreak: bestTls.length > 1 }
  }

  const generateDedupLog = (): DedupLog[] => {
    const duplicateEmployees = getDuplicateEmployees()
    const dedupLog: DedupLog[] = []

    duplicateEmployees.forEach(employeeId => {
      const bestRank = getBestRankForEmployee(employeeId)
      if (bestRank) {
        dedupLog.push({
          employeeId,
          keptTl: bestRank.tlId,
          reason: bestRank.tieBreak ? 'tie-flip' : 'best-rank',
          tieBreak: bestRank.tieBreak
        })
      }
    })

    return dedupLog
  }

  const generateUniqueClusters = (): Cluster[] => {
    const dedupLog = generateDedupLog()
    const keptEmployees = new Map<string, string>() // employeeId -> tlId
    
    console.log('Dedup log:', dedupLog)
    
    // Add all dedup decisions
    dedupLog.forEach(log => {
      keptEmployees.set(log.employeeId, log.keptTl)
    })

    // Create clusters based on TLs
    const clusters: Record<string, string[]> = {}
    
    appState.masterBallots.forEach(ballot => {
      clusters[ballot.tlId] = []
    })

    console.log('Initial clusters:', clusters)

    // Add all employees to their respective clusters
    appState.masterBallots.forEach(ballot => {
      ballot.entries.forEach(entry => {
        const keptTl = keptEmployees.get(entry.employeeId) || ballot.tlId
        if (keptTl === ballot.tlId) {
          clusters[ballot.tlId].push(entry.employeeId)
        }
      })
    })

    console.log('Final clusters before mapping:', clusters)

    const result = Object.entries(clusters).map(([tlId, employeeIds]) => ({
      id: tlId,
      ownerTl: tlId,
      employeeIds: [...new Set(employeeIds)] // Remove any duplicates
    }))

    console.log('Generated unique clusters:', result)
    return result
  }

  const dedupLog = generateDedupLog()
  const uniqueClusters = generateUniqueClusters()

  const handleLockClusters = () => {
    // Update app state with the dedup results
    setAppState({
      ...appState,
      dedupLog,
      uniqueClusters
    })
    navigate('/merge')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-semibold text-gray-900">Dedup Review</h2>
        <span className="text-sm text-gray-500">Review duplicate resolution decisions</span>
      </div>

      {/* Dedup Table */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Duplicate Resolution Decisions</h3>
        
        {dedupLog.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
            <div className="text-lg font-medium">No Duplicates Found</div>
            <div className="text-sm">All employees appear only once across team leads.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-3 font-medium text-gray-700">Employee ID</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-700">Kept in TL</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-700">Reason</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-700">Ranks</th>
                  <th className="text-left py-2 px-3 font-medium text-gray-700">Override</th>
                </tr>
              </thead>
              <tbody>
                {dedupLog.map((log) => {
                  const ranks = getEmployeeRanks(log.employeeId)
                  return (
                    <tr key={log.employeeId} className="border-b border-gray-100">
                      <td className="py-3 px-3 font-medium text-gray-900">
                        {log.employeeId}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {log.keptTl}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          {log.reason === 'best-rank' ? (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-yellow-500" />
                          )}
                          <span className="text-sm">
                            {log.reason === 'best-rank' ? 'Best Rank' : 'Tie Flip'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex gap-1">
                          {Object.entries(ranks).map(([tlId, rank]) => (
                            <span 
                              key={tlId}
                              className={cn(
                                "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium",
                                tlId === log.keptTl 
                                  ? "bg-green-100 text-green-800" 
                                  : "bg-gray-100 text-gray-600"
                              )}
                            >
                              {tlId}: {rank}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <input 
                          type="checkbox" 
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Unique Clusters Preview */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Unique Clusters Preview</h3>
        
        {uniqueClusters.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-lg font-medium">No Data Available</div>
            <div className="text-sm">Import data first to see clusters.</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {uniqueClusters.map((cluster) => (
              <div key={cluster.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">{cluster.id}</h4>
                  <span className="text-sm text-gray-500">{cluster.employeeIds.length} employees</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {cluster.employeeIds.map((employeeId) => (
                    <span 
                      key={employeeId}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {employeeId}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Statistics */}
      {appState.masterBallots.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Deduplication Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{appState.masterBallots.length}</div>
              <div className="text-sm text-gray-600">Original TLs</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{uniqueClusters.length}</div>
              <div className="text-sm text-gray-600">Unique Clusters</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{dedupLog.length}</div>
              <div className="text-sm text-gray-600">Duplicates Resolved</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {uniqueClusters.reduce((total, cluster) => total + cluster.employeeIds.length, 0)}
              </div>
              <div className="text-sm text-gray-600">Total Employees</div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        <button 
          className="btn-primary flex items-center gap-2"
          onClick={handleLockClusters}
          disabled={appState.masterBallots.length === 0}
        >
          Lock Clusters & Build Votes
          <ArrowRight className="w-4 h-4" />
        </button>
        <button 
          className="btn-secondary"
          onClick={() => navigate('/')}
        >
          Back to Import
        </button>
      </div>
    </div>
  )
} 