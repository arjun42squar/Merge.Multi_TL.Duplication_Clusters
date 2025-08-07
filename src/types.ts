export type Employee = { 
  id: string; 
  name: string; 
};

export type RankEntry = { 
  employeeId: string; 
  rank: number; 
};

export type Ballot = { 
  tlId: string; 
  entries: RankEntry[]; 
};

export type Cluster = { 
  id: string; 
  ownerTl?: string; 
  employeeIds: string[]; 
};

export type AuditRow = {
  compared: [string, string];   // employee IDs
  winner: string;
  reason:
    | "majority"
    | "tie-flip"
    | "transitive"
    | "copeland"
    | "best-rank"
    | "no-evidence-flip";
  voteBreakdown?: [number, number];
};

export type MergeNode = {
  id: string;                 // "1.A", "1.B", …, final node is "1"
  left: Cluster | MergeNode;
  right: Cluster | MergeNode;
  resultIds: string[];
  audit: AuditRow[];
};

export type DedupLog = {
  employeeId: string;
  keptTl: string;
  reason: "best-rank" | "tie-flip";
  tieBreak?: boolean;
};

export type AppState = {
  masterBallots: Ballot[];
  uniqueClusters: Cluster[];
  dedupLog: DedupLog[];
  rankOf: Record<string, Record<string, number>>;
  mergeTree?: MergeNode;
  finalRanking?: string[];
  seed: number;
}; 