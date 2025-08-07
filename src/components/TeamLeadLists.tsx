import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, FileText, Download, Info } from 'lucide-react'
import { AppState, Ballot, RankEntry } from '../types'
import { cn } from '../utils/cn'

interface TeamLeadListsProps {
  appState: AppState
  setAppState: (state: AppState) => void
}

export default function TeamLeadLists({ appState, setAppState }: TeamLeadListsProps) {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importText, setImportText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Sample data for demonstration
  const sampleData = `TL-1,Alice,1
TL-1,Bob,2
TL-1,Charlie,3
TL-2,Bob,1
TL-2,David,2
TL-2,Eve,3
TL-3,Alice,1
TL-3,Charlie,2
TL-3,Frank,3`

  const parseBallots = (text: string): Ballot[] => {
    const lines = text.trim().split('\n')
    const ballots: Record<string, RankEntry[]> = {}
    
    lines.forEach((line, index) => {
      const trimmedLine = line.trim()
      if (!trimmedLine) return // Skip empty lines
      
      const parts = trimmedLine.split(',')
      if (parts.length !== 3) {
        throw new Error(`Invalid format on line ${index + 1}: expected 3 columns, got ${parts.length}`)
      }
      
      const [tlId, employeeId, rankStr] = parts
      const rank = parseInt(rankStr.trim())
      
      if (isNaN(rank) || rank < 1) {
        throw new Error(`Invalid rank on line ${index + 1}: "${rankStr}"`)
      }
      
      if (!ballots[tlId]) {
        ballots[tlId] = []
      }
      
      ballots[tlId].push({ employeeId: employeeId.trim(), rank })
    })
    
    return Object.entries(ballots).map(([tlId, entries]) => ({
      tlId,
      entries: entries.sort((a, b) => a.rank - b.rank)
    }))
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsLoading(true)
    setUploadError(null)

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string
        setImportText(content)
        
        // Auto-import the data
        const ballots = parseBallots(content)
        setAppState({
          ...appState,
          masterBallots: ballots
        })
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Failed to parse CSV file')
        console.error('CSV parsing failed:', error)
      } finally {
        setIsLoading(false)
      }
    }

    reader.onerror = () => {
      setUploadError('Failed to read the file')
      setIsLoading(false)
    }

    reader.readAsText(file)
    
    // Reset the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleImport = () => {
    if (!importText.trim()) return
    
    setIsLoading(true)
    setUploadError(null)
    
    try {
      const ballots = parseBallots(importText)
      setAppState({
        ...appState,
        masterBallots: ballots
      })
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Failed to parse data')
      console.error('Import failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLoadSample = () => {
    setImportText(sampleData)
    setUploadError(null)
  }

  const handleMergeAndDeduplicate = () => {
    // This will be implemented in the next step
    // For now, just navigate to the next screen
    navigate('/dedup')
  }

  const getAllEmployees = () => {
    const employees = new Set<string>()
    appState.masterBallots.forEach(ballot => {
      ballot.entries.forEach(entry => {
        employees.add(entry.employeeId)
      })
    })
    return Array.from(employees)
  }

  const getEmployeeRank = (employeeId: string, tlId: string) => {
    const ballot = appState.masterBallots.find(b => b.tlId === tlId)
    const entry = ballot?.entries.find(e => e.employeeId === employeeId)
    return entry?.rank || null
  }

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

  const duplicateEmployees = getDuplicateEmployees()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-semibold text-gray-900">Team-Lead Ranked Lists</h2>
        <div className="relative group">
          <Info className="w-4 h-4 text-gray-400 cursor-help" />
          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
            Upload CSV or paste text with format: TL-ID,Employee-ID,Rank
          </div>
        </div>
      </div>

      {/* Import Section */}
      <div className="card">
        <div className="flex gap-4 mb-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button 
            className="btn-secondary flex items-center gap-2"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
          >
            <Upload className="w-4 h-4" />
            {isLoading ? 'Uploading...' : 'Upload CSV'}
          </button>
          <button 
            className="btn-secondary flex items-center gap-2"
            onClick={handleLoadSample}
            disabled={isLoading}
          >
            <FileText className="w-4 h-4" />
            Load Sample
          </button>
        </div>

        {/* Error Message */}
        {uploadError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="text-red-800 text-sm font-medium">Upload Error:</div>
            <div className="text-red-700 text-sm">{uploadError}</div>
          </div>
        )}
        
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder="Paste your data here in format: TL-ID,Employee-ID,Rank&#10;Example:&#10;TL-1,Alice,1&#10;TL-1,Bob,2&#10;TL-2,Bob,1&#10;TL-2,David,2"
          className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          disabled={isLoading}
        />
        
        <div className="mt-4 flex gap-2">
          <button 
            className="btn-primary"
            onClick={handleImport}
            disabled={isLoading || !importText.trim()}
          >
            {isLoading ? 'Processing...' : 'Import Data'}
          </button>
        </div>
      </div>

      {/* Cluster Table */}
      {appState.masterBallots.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Team-Lead Clusters</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-3 font-medium text-gray-700">Employee ID</th>
                  {appState.masterBallots.map(ballot => (
                    <th key={ballot.tlId} className="text-center py-2 px-3 font-medium text-gray-700">
                      {ballot.tlId}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {getAllEmployees().map(employeeId => {
                  const isDuplicate = duplicateEmployees.includes(employeeId)
                  return (
                    <tr key={employeeId} className="border-b border-gray-100">
                      <td className="py-2 px-3 font-medium text-gray-900">
                        {employeeId}
                      </td>
                      {appState.masterBallots.map(ballot => {
                        const rank = getEmployeeRank(employeeId, ballot.tlId)
                        return (
                          <td key={ballot.tlId} className="text-center py-2 px-3">
                            {rank ? (
                              <span className={cn(
                                "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium",
                                isDuplicate 
                                  ? "bg-yellow-100 text-yellow-800" 
                                  : "bg-gray-100 text-gray-800"
                              )}>
                                {rank}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Statistics */}
      {appState.masterBallots.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{appState.masterBallots.length}</div>
              <div className="text-sm text-gray-600">Team Leads</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{getAllEmployees().length}</div>
              <div className="text-sm text-gray-600">Unique Employees</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{duplicateEmployees.length}</div>
              <div className="text-sm text-gray-600">Duplicates</div>
            </div>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        <button 
          className="btn-primary"
          onClick={handleMergeAndDeduplicate}
          disabled={appState.masterBallots.length === 0}
        >
          Merge & Deduplicate
        </button>
        <button 
          className="btn-secondary"
          onClick={() => {
            setImportText('')
            setAppState({ ...appState, masterBallots: [] })
            setUploadError(null)
          }}
        >
          Reset
        </button>
      </div>
    </div>
  )
} 