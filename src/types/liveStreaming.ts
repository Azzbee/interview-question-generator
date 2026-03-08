/**
 * Type definitions for Real-Time Question Streaming feature
 */

import { Question } from './index.js';

export interface InterviewPlan {
  overview: {
    totalDuration: number; // minutes
    targetQuestions: number;
    difficulty: 'foundational' | 'intermediate' | 'advanced' | 'expert';
  };

  phases?: Array<{
    name: string;
    duration: number;
    focus: string;
  }>;

  coverageGoals: {
    technical: number;      // 0-1 target
    behavioral: number;
    projectDeepDive: number;
    cultural: number;
  };
}

export interface LiveQuestionSuggestion {
  id: string;
  timestamp: number;

  trigger: 'coverage_gap' | 'weak_area_detected' | 'interesting_answer' | 'time_checkpoint' | 'deviation_detected';

  suggestedQuestion: Question;

  urgency: 'immediate' | 'when_convenient' | 'end_of_interview';

  reasoning: string;

  context: {
    relatedTranscript: string;
    topicArea: string;
    interviewPhase: string;
    minutesElapsed: number;
  };

  metadata: {
    confidence: number; // 0-1
    dismissed?: boolean;
    asked?: boolean;
    effectiveness?: number;
  };
}

export interface InterviewState {
  startTime: number;
  currentMinute: number;

  plan: InterviewPlan;

  coverage: {
    technical: number;      // 0-1
    behavioral: number;
    projectDeepDive: number;
    cultural: number;
  };

  topicsCovered: Set<string>;
  questionsAsked: Question[];

  candidatePerformance: {
    technicalStrength: number;    // 0-10
    communicationClarity: number;
    enthusiasm: number;
  };

  flags: {
    runningBehind: boolean;
    candidateStruggling: boolean;
    interviewerOffScript: boolean;
  };
}

export interface TranscriptSegment {
  timestamp: number;
  speaker: 'interviewer' | 'candidate';
  text: string;
  topics: string[];
  sentiment?: 'positive' | 'neutral' | 'negative';
}
