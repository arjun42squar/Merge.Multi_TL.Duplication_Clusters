import { useNavigate } from 'react-router-dom'
import { Download, FileText, Eye, EyeOff, Trophy, Award } from 'lucide-react'
import { AppState, AuditRow } from '../types'
import { useState } from 'react'
import { cn } from '../utils/cn'

interface FinalRankingProps {
  appState: AppState
  setAppState: (state: AppState) => void
}

export default function FinalRanking({ appState, setAppState }: FinalRankingProps) {
  const navigate = useNavigate()
  const [showFullLogs, setShowFullLogs] = useState(false)

  // Mock final ranking data
  const mockFinalRanking = [
    'Alice', 'Eve', 'Charlie', 'Frank', 'Bob', 'David', 'Grace'
  ]

  const mockAuditLogs: AuditRow[] = [
    { compared: ['Alice', 'Eve'], winner: 'Alice', reason: 'majority', voteBreakdown: [2, 1] },
    { compared: ['Alice', 'Charlie'], winner: 'Alice', reason: 'majority', voteBreakdown: [2, 0] },
    { compared: ['Eve', 'Charlie'], winner: 'Eve', reason: 'tie-flip', voteBreakdown: [1, 1] },
    { compared: ['Frank', 'Bob'], winner: 'Frank', reason: 'transitive' },
    { compared: ['David', 'Grace'], winner: 'David', reason: 'best-rank' }
  ]

  const handleDownloadCSV = () => {
    const csvContent = `Rank,Employee ID\n${mockFinalRanking.map((employee, index) => `${index + 1},${employee}`).join('\n')}`
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'final-ranking.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadAudit = () => {
    const auditData = {
      finalRanking: mockFinalRanking,
      auditLogs: mockAuditLogs,
      timestamp: new Date().toISOString()
    }
    const blob = new Blob([JSON.stringify(auditData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'audit-log.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const getReasonColor = (reason: string) => {
    switch (reason) {
      case 'majority': return 'bg-green-100 text-green-800'
      case 'tie-flip': return 'bg-yellow-100 text-yellow-800'
      case 'transitive': return 'bg-blue-100 text-blue-800'
      case 'copeland': return 'bg-purple-100 text-purple-800'
      case 'best-rank': return 'bg-indigo-100 text-indigo-800'
      case 'no-evidence-flip': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-semibold text-gray-900">Final Ranking & Audit</h2>
        <span className="text-sm text-gray-500">Conflict-free ranking with full audit trail</span>
      </div>

      {/* Final Ranking */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Final Ranking</h3>
          <div className="flex gap-2">
            <button 
              className="btn-secondary flex items-center gap-2"
              onClick={handleDownloadCSV}
            >
              <Download className="w-4 h-4" />
              Download CSV
            </button>
            <button 
              className="btn-secondary flex items-center gap-2"
              onClick={handleDownloadAudit}
            >
              <FileText className="w-4 h-4" />
              Download Audit
            </button>
          </div>
        </div>
        
        <div className="space-y-3">
          {mockFinalRanking.map((employee, index) => (
            <div key={employee} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-center w-8 h-8 bg-primary-100 rounded-full">
                <span className="text-sm font-bold text-primary-600">{index + 1}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-500" />
                <span className="font-medium text-gray-900">{employee}</span>
              </div>
              {index === 0 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  Top Performer
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Audit Logs</h3>
          <button 
            className="btn-secondary flex items-center gap-2"
            onClick={() => setShowFullLogs(!showFullLogs)}
          >
            {showFullLogs ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showFullLogs ? 'Hide Full Logs' : 'Show Full Logs'}
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 px-3 font-medium text-gray-700">Compared</th>
                <th className="text-left py-2 px-3 font-medium text-gray-700">Winner</th>
                <th className="text-left py-2 px-3 font-medium text-gray-700">Reason</th>
                <th className="text-left py-2 px-3 font-medium text-gray-700">Vote Breakdown</th>
              </tr>
            </thead>
            <tbody>
              {mockAuditLogs.map((log, index) => (
                <tr key={index} className="border-b border-gray-100">
                  <td className="py-3 px-3">
                    <span className="font-medium text-gray-900">
                      {log.compared[0]} vs {log.compared[1]}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      {log.winner}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className={cn(
                      "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium",
                      getReasonColor(log.reason)
                    )}>
                      {log.reason.replace('-', ' ')}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    {log.voteBreakdown ? (
                      <span className="text-sm text-gray-600">
                        {log.voteBreakdown[0]} - {log.voteBreakdown[1]}
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="text-2xl font-bold text-gray-900">{mockFinalRanking.length}</div>
          <div className="text-sm text-gray-500">Total Employees</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-green-600">{mockAuditLogs.filter(log => log.reason === 'majority').length}</div>
          <div className="text-sm text-gray-500">Majority Decisions</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-yellow-600">{mockAuditLogs.filter(log => log.reason === 'tie-flip').length}</div>
          <div className="text-sm text-gray-500">Tie Breaks</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-blue-600">{mockAuditLogs.filter(log => log.reason === 'transitive').length}</div>
          <div className="text-sm text-gray-500">Transitive Wins</div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-4">
        <button 
          className="btn-primary flex items-center gap-2"
          onClick={() => navigate('/')}
        >
          <Award className="w-4 h-4" />
          Start New Ranking
        </button>
        <button 
          className="btn-secondary"
          onClick={() => navigate('/merge')}
        >
          Back to Merge
        </button>
      </div>
    </div>
  )
} 