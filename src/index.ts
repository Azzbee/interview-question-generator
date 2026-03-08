/**
 * Interview Question Generator
 *
 * A production-grade TypeScript module for generating specialized interview questions
 * from candidate CVs using Claude AI.
 *
 * @example
 * ```typescript
 * import { QuestionGenerator } from 'interview-question-generator';
 *
 * const generator = new QuestionGenerator({ apiKey: process.env.ANTHROPIC_API_KEY });
 *
 * const result = await generator.generateQuestions({
 *   type: 'text',
 *   content: cvText
 * });
 *
 * console.log(result.questions);
 * ```
 */

// Export main class
export { QuestionGenerator } from './generators/questionGenerator.js';

// Export all types
export type {
  // Input types
  CVInput,
  InterviewTranscript,
  TranscriptExchange,
  TranscriptMetadata,
  CandidatePerformance,

  // CV types
  ParsedCV,
  StructuredCV,
  CVMetadata,
  WorkExperience,
  Education,
  Skills,
  Project,
  Publication,
  SeniorityLevel,

  // Question types
  Question,
  QuestionCategory,
  QuestionContext,
  QuestionEvaluation,
  QuestionMetadata,
  QuestionPriority,

  // Output types
  QuestionGenerationOutput,
  CategorizedQuestions,
  InterviewStrategy,
  DifficultyLevel,

  // Configuration
  GeneratorConfig,

  // Error types
  ErrorCode,
} from './types/index.js';

// Export error class
export { QuestionGenerationError } from './types/index.js';

// Export utility classes (advanced users)
export { CVAnalyzer } from './analyzers/cvAnalyzer.js';
export { TranscriptAnalyzer } from './analyzers/transcriptAnalyzer.js';
export type { TranscriptAnalysis } from './analyzers/transcriptAnalyzer.js';
export { PromptBuilder } from './generators/promptBuilder.js';

// Export parsers (advanced users)
export { parseCV } from './parsers/cvParser.js';
export { parsePDF, parsePDFBuffer } from './parsers/pdfParser.js';
export { parseDOCX, parseDOCXBuffer } from './parsers/docxParser.js';
export { parseText } from './parsers/textParser.js';

// Export new features
export { RedFlagDetector } from './services/redFlagDetector.js';
export { LiveQuestionAdvisor } from './services/liveQuestionAdvisor.js';

// Export new feature types
export type {
  // Red Flag types
  RedFlag,
  RedFlagType,
  RedFlagSeverity,
  RedFlagCategory,
  CVRedFlags,
} from './types/redFlags.js';

export type {
  // Live Streaming types
  LiveQuestionSuggestion,
  InterviewPlan,
  InterviewState,
  TranscriptSegment,
} from './types/liveStreaming.js';
