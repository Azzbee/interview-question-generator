/**
 * Type definitions for the Interview Question Generator
 */

// ============================================================================
// CV Input Types
// ============================================================================

export type CVInput =
  | { type: 'text'; content: string }
  | { type: 'pdf'; filePath: string }
  | { type: 'docx'; filePath: string }
  | {
      type: 'buffer';
      buffer: Buffer;
      mimeType: 'application/pdf' | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };

// ============================================================================
// Parsed CV Structure
// ============================================================================

export interface WorkExperience {
  company: string;
  title: string;
  startDate: string;
  endDate: string | 'Present';
  duration: string; // "2 years 3 months"
  responsibilities: string[];
  achievements: string[];
  technologies: string[];
}

export interface Education {
  institution: string;
  degree: string;
  field: string;
  graduationDate: string;
  gpa?: string;
  relevantCoursework?: string[];
}

export interface Skills {
  technical: string[];
  soft: string[];
  languages: string[];
  certifications: string[];
}

export interface Project {
  name: string;
  description: string;
  technologies: string[];
  link?: string;
}

export interface Publication {
  title: string;
  venue: string;
  date: string;
}

export interface StructuredCV {
  name?: string;
  email?: string;
  phone?: string;
  summary?: string;
  experience: WorkExperience[];
  education: Education[];
  skills: Skills;
  projects?: Project[];
  publications?: Publication[];
}

export type SeniorityLevel = 'entry' | 'mid' | 'senior' | 'principal' | 'executive';

export interface CVMetadata {
  seniorityLevel: SeniorityLevel;
  primaryRole: string; // "Software Engineer", "Data Scientist", etc.
  yearsOfExperience: number;
  topSkills: string[]; // Top 5-7 skills by frequency/recency
  industryExperience: string[]; // Finance, Healthcare, etc.
}

export interface ParsedCV {
  rawText: string;
  structured: StructuredCV;
  metadata: CVMetadata;
}

// ============================================================================
// Interview Transcript Types
// ============================================================================

export interface TranscriptExchange {
  timestamp: number;
  speaker: 'interviewer' | 'candidate';
  text: string;
}

export interface CandidatePerformance {
  technical?: number; // 0-10
  communication?: number;
  problemSolving?: number;
}

export interface TranscriptMetadata {
  topicsCovered?: string[];
  interviewerNotes?: string;
  candidatePerformance?: CandidatePerformance;
}

export interface InterviewTranscript {
  sessionId: string;
  date: string;
  duration: number; // minutes
  exchanges: TranscriptExchange[];
  metadata?: TranscriptMetadata;
}

// ============================================================================
// Question Types
// ============================================================================

export type QuestionCategory =
  | 'technical'
  | 'behavioral'
  | 'project_deep_dive'
  | 'problem_solving'
  | 'leadership'
  | 'system_design'
  | 'cultural_fit';

export type QuestionPriority = 'must_ask' | 'should_ask' | 'optional';

export interface QuestionContext {
  derivedFrom: string; // Which part of CV/transcript inspired this
  cvReference?: string; // Quote from CV that triggered this question
  transcriptReference?: string; // Previous exchange that needs follow-up
}

export interface QuestionEvaluation {
  whatToLookFor: string[]; // Key signals in the answer
  redFlags: string[]; // Warning signs
  excellentAnswer: string; // Brief description of a great answer
}

export interface QuestionMetadata {
  difficulty: 1 | 2 | 3 | 4 | 5; // 1=basic, 5=expert
  estimatedTime: number; // minutes
  priority: QuestionPriority;
  tags: string[]; // ['python', 'machine_learning', 'leadership']
}

export interface Question {
  id: string;
  category: QuestionCategory;
  question: string; // The actual question to ask
  context: QuestionContext;
  rationale: string; // Why this question matters for THIS candidate
  followUps: string[]; // 2-3 follow-up questions based on potential answers
  evaluation: QuestionEvaluation;
  metadata: QuestionMetadata;
}

// ============================================================================
// Interview Strategy
// ============================================================================

export type DifficultyLevel = 'foundational' | 'intermediate' | 'advanced' | 'expert';

export interface InterviewStrategy {
  recommendedDuration: number; // minutes
  focusAreas: string[];
  avoidTopics: string[]; // Already covered in transcript
  difficultyLevel: DifficultyLevel;
  specialConsiderations: string[];
}

// ============================================================================
// Output Types
// ============================================================================

export interface CategorizedQuestions {
  technical: Question[];
  behavioral: Question[];
  projectDeep: Question[];
  problemSolving: Question[];
  leadership: Question[]; // Only if senior+
  systemDesign: Question[]; // Only if mid+
}

export interface QuestionGenerationOutput {
  candidateName: string;
  generatedAt: string; // ISO timestamp
  interviewStrategy: InterviewStrategy;
  questions: Question[];
  categorizedQuestions: CategorizedQuestions;
  parsedCV: ParsedCV; // Added for red flag detection and live advisor features
}

// ============================================================================
// Error Types
// ============================================================================

export type ErrorCode =
  | 'CV_PARSE_ERROR'
  | 'CLAUDE_API_ERROR'
  | 'INVALID_RESPONSE'
  | 'VALIDATION_ERROR'
  | 'FILE_NOT_FOUND'
  | 'UNSUPPORTED_FORMAT';

export class QuestionGenerationError extends Error {
  constructor(
    message: string,
    public code: ErrorCode,
    public details?: unknown
  ) {
    super(message);
    this.name = 'QuestionGenerationError';
    Object.setPrototypeOf(this, QuestionGenerationError.prototype);
  }
}

// ============================================================================
// API Configuration
// ============================================================================

export interface GeneratorConfig {
  apiKey: string;
  model?: string; // Default: 'claude-sonnet-4-20250514'
  maxTokens?: number; // Default: 4096
  temperature?: number; // Default: 0.7
}
