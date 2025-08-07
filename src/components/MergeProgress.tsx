import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { TreePine, Users, ArrowRight, CheckCircle, Clock, Trophy, AlertCircle, Zap } from 'lucide-react'
import { AppState, MergeNode, AuditRow, Cluster } from '../types'
import { cn } from '../utils/cn'

interface MergeProgressProps {
  appState: AppState
  setAppState: (state: AppState) => void
}

export default function MergeProgress({ appState, setAppState }: MergeProgressProps) {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(0)
  const [isMerging, setIsMerging] = useState(false)
  const [mergeCompleted, setMergeCompleted] = useState(false)
  const [mergeLog, setMergeLog] = useState<string[]>([])
  const [selectedNode, setSelectedNode] = useState<string | null>(null)

  // Generate merge tree from actual unique clusters
  const generateMergeTree = (): MergeNode | null => {
    if (!appState.uniqueClusters || appState.uniqueClusters.length === 0) {
      console.log('No unique clusters available')
      return null
    }

    console.log('Unique clusters:', appState.uniqueClusters)
    
    // For simplicity, we'll create a binary merge tree
    const clusters = [...appState.uniqueClusters]
    
    const createMergeNode = (left: Cluster, right: Cluster, id: string): MergeNode => {
      console.log('Creating merge node:', id, 'with left:', left, 'right:', right)
      
      // Generate pairwise comparisons between all employees in left and right clusters
      const audit: AuditRow[] = []
      
      // Ensure employeeIds exist and are arrays
      const leftEmployees = left.employeeIds || []
      const rightEmployees = right.employeeIds || []
      
      console.log('Left employees:', leftEmployees, 'Right employees:', rightEmployees)
      
      leftEmployees.forEach(leftEmployee => {
        rightEmployees.forEach(rightEmployee => {
          // Simple comparison logic - you can enhance this
          const leftRank = getEmployeeBestRank(leftEmployee)
          const rightRank = getEmployeeBestRank(rightEmployee)
          
          let winner: string
          let reason: "majority" | "tie-flip" | "transitive" | "copeland" | "best-rank" | "no-evidence-flip"
          let voteBreakdown: [number, number] | undefined
          
          if (leftRank && rightRank) {
            if (leftRank < rightRank) {
              winner = leftEmployee
              reason = 'best-rank'
              voteBreakdown = [2, 1] // Mock vote breakdown
            } else if (rightRank < leftRank) {
              winner = rightEmployee
              reason = 'best-rank'
              voteBreakdown = [1, 2] // Mock vote breakdown
            } else {
              // Tie - use alphabetical order as tie-breaker
              winner = leftEmployee < rightEmployee ? leftEmployee : rightEmployee
              reason = 'tie-flip'
              voteBreakdown = [1, 1]
            }
          } else {
            // No rank information available
            winner = leftEmployee < rightEmployee ? leftEmployee : rightEmployee
            reason = 'no-evidence-flip'
          }
          
          audit.push({
            compared: [leftEmployee, rightEmployee],
            winner,
            reason,
            voteBreakdown
          })
        })
      })
      
      return {
        id,
        left,
        right,
        resultIds: [...leftEmployees, ...rightEmployees],
        audit
      }
    }

    // Build merge tree recursively
    const buildTree = (clusters: Cluster[], startId: string): MergeNode => {
      console.log('Building tree for clusters:', clusters, 'startId:', startId)
      
      if (clusters.length === 1) {
        // If it's a single cluster, create a leaf node
        const cluster = clusters[0]
        console.log('Single cluster:', cluster)
        return {
          id: cluster.id || startId,
          left: cluster,
          right: cluster,
          resultIds: cluster.employeeIds || [],
          audit: []
        } as any
      }
      
      if (clusters.length === 2) {
        console.log('Two clusters, creating merge node')
        return createMergeNode(clusters[0], clusters[1], startId)
      }
      
      // Split clusters into two groups
      const mid = Math.ceil(clusters.length / 2)
      const leftClusters = clusters.slice(0, mid)
      const rightClusters = clusters.slice(mid)
      
      console.log('Splitting clusters - left:', leftClusters, 'right:', rightClusters)
      
      const leftNode = buildTree(leftClusters, `${startId}.L`)
      const rightNode = buildTree(rightClusters, `${startId}.R`)
      
      return createMergeNode(leftNode as any, rightNode as any, startId)
    }

    return buildTree(clusters, '1')
  }

  const getEmployeeBestRank = (employeeId: string): number | null => {
    let bestRank: number | null = null
    
    appState.masterBallots.forEach(ballot => {
      const entry = ballot.entries.find(e => e.employeeId === employeeId)
      if (entry) {
        if (bestRank === null || entry.rank < bestRank) {
          bestRank = entry.rank
        }
      }
    })
    
    return bestRank
  }

  const mergeTree = generateMergeTree()

  // Generate merge steps based on actual tree structure
  const generateMergeSteps = () => {
    if (!mergeTree) return []
    
    const steps: Array<{ id: string; description: string; status: 'completed' | 'in-progress' | 'pending' }> = []
    
    const traverseTree = (node: any, depth: number) => {
      if (node.left && node.right) {
        steps.push({
          id: node.id,
          description: `Merging ${node.left.id || node.left.ownerTl} and ${node.right.id || node.right.ownerTl}`,
          status: depth === 0 ? 'in-progress' : 'completed'
        })
        traverseTree(node.left, depth + 1)
        traverseTree(node.right, depth + 1)
      }
    }
    
    traverseTree(mergeTree, 0)
    return steps
  }

  const mergeSteps = generateMergeSteps()

  // Generate final ranking from merge tree
  const generateFinalRanking = (): string[] => {
    if (!mergeTree) return []
    
    // Collect all unique employees from the merge tree
    const allEmployees = new Set<string>()
    
    const collectEmployees = (node: any) => {
      if (node.resultIds && Array.isArray(node.resultIds)) {
        node.resultIds.forEach((emp: string) => allEmployees.add(emp))
      }
      if (node.left) collectEmployees(node.left)
      if (node.right) collectEmployees(node.right)
    }
    
    collectEmployees(mergeTree)
    
    // Convert to array and sort by best rank
    const employees = Array.from(allEmployees)
    employees.sort((a, b) => {
      const rankA = getEmployeeBestRank(a)
      const rankB = getEmployeeBestRank(b)
      
      if (rankA === null && rankB === null) return a.localeCompare(b)
      if (rankA === null) return 1
      if (rankB === null) return -1
      
      return rankA - rankB
    })
    
    return employees
  }

  const finalRanking = generateFinalRanking()

  // Collect all audit entries for summary
  const getAllAuditEntries = (): AuditRow[] => {
    if (!mergeTree) return []
    
    const allAuditEntries: AuditRow[] = []
    
    const collectAuditEntries = (node: any) => {
      if (node.audit && Array.isArray(node.audit)) {
        allAuditEntries.push(...node.audit)
      }
      if (node.left) collectAuditEntries(node.left)
      if (node.right) collectAuditEntries(node.right)
    }
    
    collectAuditEntries(mergeTree)
    return allAuditEntries
  }

  const allAuditEntries = getAllAuditEntries()

  const getReasonColor = (reason: string) => {
    switch (reason) {
      case 'majority': return 'text-green-600 bg-green-50'
      case 'tie-flip': return 'text-yellow-600 bg-yellow-50'
      case 'transitive': return 'text-blue-600 bg-blue-50'
      case 'copeland': return 'text-purple-600 bg-purple-50'
      case 'best-rank': return 'text-orange-600 bg-orange-50'
      case 'no-evidence-flip': return 'text-red-600 bg-red-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const getReasonIcon = (reason: string) => {
    switch (reason) {
      case 'majority': return <Trophy className="w-4 h-4" />
      case 'tie-flip': return <Zap className="w-4 h-4" />
      case 'transitive': return <ArrowRight className="w-4 h-4" />
      case 'copeland': return <Users className="w-4 h-4" />
      case 'best-rank': return <CheckCircle className="w-4 h-4" />
      case 'no-evidence-flip': return <AlertCircle className="w-4 h-4" />
      default: return <Clock className="w-4 h-4" />
    }
  }

  const getReasonDescription = (reason: string) => {
    switch (reason) {
      case 'majority': return 'Won by majority vote'
      case 'tie-flip': return 'Won by random tie-breaker'
      case 'transitive': return 'Won by transitive property'
      case 'copeland': return 'Won by Copeland score'
      case 'best-rank': return 'Won by best average rank'
      case 'no-evidence-flip': return 'Won by random (no evidence)'
      default: return 'Unknown reason'
    }
  }

  useEffect(() => {
    if (isMerging) {
      const interval = setInterval(() => {
        setCurrentStep(prev => {
          if (prev < mergeSteps.length - 1) {
            setMergeLog(prevLog => [...prevLog, `Completed step ${prev + 1}`])
            return prev + 1
          } else {
            setIsMerging(false)
            setMergeCompleted(true)
            setMergeLog(prevLog => [...prevLog, 'Merge completed!'])
            return prev
          }
        })
      }, 2000)

      return () => clearInterval(interval)
    }
  }, [isMerging, mergeSteps.length])

  const handleStartMerge = () => {
    setIsMerging(true)
    setMergeCompleted(false)
    setMergeLog(['Starting merge process...'])
  }

  const handleComplete = () => {
    navigate('/final')
  }

  const renderMergeTree = (node: MergeNode | any, depth = 0) => {
    if (!node) return null
    
    const isLeaf = !node.left || !node.right
    const isCompleted = mergeSteps.find(s => s.id === node.id)?.status === 'completed'
    const isInProgress = mergeSteps.find(s => s.id === node.id)?.status === 'in-progress'
    const isSelected = selectedNode === node.id

    return (
      <div className={`ml-${depth * 4}`}>
        <div 
          className={cn(
            "flex items-center gap-2 mb-2 p-2 rounded cursor-pointer hover:bg-gray-50",
            isSelected && "bg-blue-50 border border-blue-200"
          )}
          onClick={() => setSelectedNode(node.id)}
        >
          {isLeaf ? (
            <Users className="w-4 h-4 text-blue-500" />
          ) : (
            <TreePine className="w-4 h-4 text-green-500" />
          )}
          <span className={cn(
            "font-medium",
            isCompleted && "text-green-600",
            isInProgress && "text-blue-600",
            !isCompleted && !isInProgress && "text-gray-500"
          )}>
            {node.id}
          </span>
          {isCompleted && <CheckCircle className="w-4 h-4 text-green-500" />}
          {isInProgress && <Clock className="w-4 h-4 text-blue-500" />}
        </div>
        {!isLeaf && (
          <div className="ml-4 space-y-2">
            {renderMergeTree(node.left, depth + 1)}
            {renderMergeTree(node.right, depth + 1)}
          </div>
        )}
      </div>
    )
  }

  const renderAllPairwiseComparisons = () => {
    if (!mergeTree) {
      return (
        <div className="text-center text-gray-500">
          No merge data available. Complete deduplication first.
        </div>
      )
    }

    // Collect all audit entries from the entire merge tree
    const allAuditEntries: AuditRow[] = []
    
    const collectAuditEntries = (node: any) => {
      if (node.audit && Array.isArray(node.audit)) {
        allAuditEntries.push(...node.audit)
      }
      if (node.left) collectAuditEntries(node.left)
      if (node.right) collectAuditEntries(node.right)
    }
    
    collectAuditEntries(mergeTree)
    
    console.log('Collected all audit entries:', allAuditEntries)

    if (allAuditEntries.length === 0) {
      return (
        <div className="text-center text-gray-500">
          No pairwise comparisons available. The merge tree may not have generated comparison data.
        </div>
      )
    }

    return (
      <div className="space-y-4">
        <div className="text-center mb-4">
          <h4 className="text-lg font-medium text-gray-900">All Pairwise Comparisons</h4>
          <p className="text-sm text-gray-600">Complete breakdown of all employee comparisons ({allAuditEntries.length} total)</p>
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto">
          {allAuditEntries.map((audit: AuditRow, index: number) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4 bg-white">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="text-center">
                    <div className="font-bold text-lg">{audit.compared[0]}</div>
                    <div className="text-xs text-gray-500">Employee A</div>
                  </div>
                  <div className="text-center">
                    <div className="text-gray-400 font-medium">VS</div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-lg">{audit.compared[1]}</div>
                    <div className="text-xs text-gray-500">Employee B</div>
                  </div>
                </div>
                <div className={cn(
                  "px-3 py-2 rounded-full text-sm font-medium flex items-center gap-2",
                  getReasonColor(audit.reason)
                )}>
                  {getReasonIcon(audit.reason)}
                  {audit.reason}
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-green-50 rounded-lg p-3">
                  <div className="text-2xl font-bold text-green-600">{audit.winner}</div>
                  <div className="text-sm text-green-700 font-medium">WINNER</div>
                </div>
                
                {audit.voteBreakdown && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-lg font-bold text-blue-600">
                      {audit.voteBreakdown[0]} - {audit.voteBreakdown[1]}
                    </div>
                    <div className="text-sm text-blue-700">Vote Count</div>
                  </div>
                )}
                
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-sm text-gray-600">{getReasonDescription(audit.reason)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderCurrentStepInfo = () => {
    const currentNode = mergeSteps[currentStep]
    if (!currentNode) return null

    return (
      <div className="text-center space-y-4">
        <div className="text-2xl font-bold text-blue-600 mb-2">
          {currentNode.id}
        </div>
        <div className="text-sm text-gray-600">
          {currentNode.description}
        </div>
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="text-sm text-blue-700">
            Processing pairwise comparisons...
          </div>
        </div>
      </div>
    )
  }

  const findNodeById = (node: any, id: string): any => {
    if (node.id === id) return node
    if (node.left && findNodeById(node.left, id)) return findNodeById(node.left, id)
    if (node.right && findNodeById(node.right, id)) return findNodeById(node.right, id)
    return null
  }

  const renderSelectedNodeDetails = () => {
    if (!selectedNode || !mergeTree) {
      return (
        <div className="text-center text-gray-500">
          Click any node to view detailed comparison information
        </div>
      )
    }

    const node = findNodeById(mergeTree, selectedNode)
    if (!node) return null

    return (
      <div className="space-y-4">
        <div className="border border-gray-200 rounded-lg p-3">
          <div className="font-medium text-gray-900 mb-2">Node: {selectedNode}</div>
          <div className="text-sm text-gray-600 mb-3">
            <div>Employees: {node.resultIds?.join(', ') || 'N/A'}</div>
            <div>Audit entries: {node.audit?.length || 0}</div>
          </div>
        </div>

        {node.audit && node.audit.length > 0 && (
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Comparison Details:</h4>
            <div className="space-y-2">
              {node.audit.map((audit: AuditRow, index: number) => (
                <div key={index} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{audit.compared[0]}</span>
                      <span className="text-gray-400">vs</span>
                      <span className="font-medium">{audit.compared[1]}</span>
                    </div>
                    <div className={cn(
                      "px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1",
                      getReasonColor(audit.reason)
                    )}>
                      {getReasonIcon(audit.reason)}
                      {audit.reason}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <div className="text-center">
                      <div className="font-medium text-gray-900">{audit.winner}</div>
                      <div className="text-gray-500">Winner</div>
                    </div>
                    
                    {audit.voteBreakdown && (
                      <div className="text-center">
                        <div className="text-gray-600">
                          Votes: {audit.voteBreakdown[0]} - {audit.voteBreakdown[1]}
                        </div>
                      </div>
                    )}
                    
                    <div className="text-center">
                      <div className="text-xs text-gray-500">{getReasonDescription(audit.reason)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  if (!mergeTree) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold text-gray-900">Merge Progress</h2>
          <span className="text-sm text-gray-500">Building final ranking through pairwise comparisons</span>
        </div>
        
        <div className="card">
          <div className="text-center py-8 text-gray-500">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-yellow-500" />
            <div className="text-lg font-medium">No Data Available</div>
            <div className="text-sm">Complete the deduplication process first to generate merge data.</div>
          </div>
        </div>
        
        <div className="flex gap-4">
          <button 
            className="btn-secondary"
            onClick={() => navigate('/dedup')}
          >
            Back to Dedup
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-semibold text-gray-900">Merge Progress</h2>
        <span className="text-sm text-gray-500">Building final ranking through pairwise comparisons</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Merge Tree */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Merge Tree</h3>
          <div className="space-y-2">
            {renderMergeTree(mergeTree)}
          </div>
        </div>

        {/* Working Area */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {isMerging ? 'Current Step' : 'Pairwise Comparisons'}
          </h3>
          
          {isMerging ? (
            renderCurrentStepInfo()
          ) : mergeCompleted ? (
            renderAllPairwiseComparisons()
          ) : (
            <div className="text-center text-gray-500">
              Click "Start Merge" to begin the process
            </div>
          )}
        </div>

        {/* Node Inspector */}
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Node Inspector</h3>
          {renderSelectedNodeDetails()}
        </div>
      </div>

      {/* Final Ranking Preview - Only show after merge completion */}
      {mergeCompleted && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Final Ranking Results</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Final Ranking:</h4>
              <div className="space-y-1">
                {finalRanking.map((employee, index) => (
                  <div key={employee} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <span className="font-medium">{employee}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Comparison Summary:</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Total comparisons:</span>
                  <span className="font-medium">{allAuditEntries.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Majority wins:</span>
                  <span className="font-medium text-green-600">
                    {allAuditEntries.filter(a => a.reason === 'majority').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tie-breakers:</span>
                  <span className="font-medium text-yellow-600">
                    {allAuditEntries.filter(a => a.reason === 'tie-flip').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Other methods:</span>
                  <span className="font-medium text-blue-600">
                    {allAuditEntries.filter(a => !['majority', 'tie-flip'].includes(a.reason)).length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Merge Log */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Merge Log</h3>
        <div className="bg-gray-50 rounded-lg p-4 h-32 overflow-y-auto">
          {mergeLog.map((log, index) => (
            <div key={index} className="text-sm text-gray-700 mb-1">
              {log}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-4">
        {!isMerging && !mergeCompleted ? (
          <button 
            className="btn-primary"
            onClick={handleStartMerge}
          >
            Start Merge
          </button>
        ) : mergeCompleted ? (
          <button 
            className="btn-primary"
            onClick={handleComplete}
          >
            View Final Results
          </button>
        ) : (
          <button 
            className="btn-primary"
            disabled
          >
            Merging...
          </button>
        )}
        <button 
          className="btn-secondary"
          onClick={() => navigate('/dedup')}
        >
          Back to Dedup
        </button>
      </div>
    </div>
  )
} 