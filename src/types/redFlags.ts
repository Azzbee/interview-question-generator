/**
 * Type definitions for CV Red Flag Detection feature
 */

export type RedFlagType =
  | 'frequent_job_hopping'
  | 'employment_gap'
  | 'skill_exaggeration'
  | 'title_inflation'
  | 'education_mismatch'
  | 'technology_obsolescence'
  | 'vague_responsibilities'
  | 'missing_achievements'
  | 'overqualified'
  | 'underqualified'
  | 'lack_of_progression'
  | 'lateral_moves_only'
  | 'industry_mismatch'
  | 'short_tenure_pattern'
  | 'unexplained_career_change'
  | 'credential_inflation'
  | 'buzzword_heavy';

export type RedFlagSeverity = 'low' | 'medium' | 'high' | 'critical';

export type RedFlagCategory =
  | 'career_pattern'
  | 'skills'
  | 'education'
  | 'experience_quality'
  | 'cultural_fit';

export interface RedFlag {
  id: string;

  type: RedFlagType;

  severity: RedFlagSeverity;

  evidence: string;

  analysis: string;

  suggestedQuestion: string;

  alternativeQuestions: string[];

  confidence: number; // 0-1

  mitigatingFactors?: string[];

  category: RedFlagCategory;
}

export interface CVRedFlags {
  candidateName: string;
  analyzedAt: string; // ISO timestamp

  flags: RedFlag[];

  overallSeverity: RedFlagSeverity;

  summary: string;

  recommendedAction: string;

  priorityFlags: RedFlag[]; // Top 3 most important
}
