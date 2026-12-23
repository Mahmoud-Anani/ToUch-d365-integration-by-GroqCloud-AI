export interface EvidenceRef {
  entitySet: string;
  field: string;
  recordKey?: string;
  note?: string;
}

export interface Assumption {
  parameter: string;
  value: number | string;
  basis: 'ERP observed' | 'User configured' | 'Documented default';
  rationale: string;
}

export interface OptimizationRecommendation {
  id: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  quantifiedImpact?: number;
  impactUnit?: string;
  formula?: string;
  evidence: EvidenceRef[];
}

export interface OptimizationRun {
  id: string;
  module: 'scheduling' | 'inventory' | 'procurement' | 'workforce' | 'financial' | 'scenario';
  generatedAt: string;
  objective: string;
  constraints: string[];
  solver: string;
  status: 'optimal' | 'feasible' | 'heuristic' | 'infeasible';
  assumptions: Assumption[];
  dataQuality: { complete: boolean; entityCount: number; incompleteEntities: string[] };
  score?: number;
  summary: Record<string, number | string | null | Record<string, number>>;
  recommendations: OptimizationRecommendation[];
}
