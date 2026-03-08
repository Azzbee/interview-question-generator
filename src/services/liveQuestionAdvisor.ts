/**
 * Live Question Advisor - Real-time interview question suggestions
 * Monitors interview transcripts and suggests questions dynamically
 */

import Anthropic from '@anthropic-ai/sdk';
import {
  LiveQuestionSuggestion,
  InterviewState,
  InterviewPlan,
  TranscriptSegment,
} from '../types/liveStreaming.js';
import { Question, ParsedCV } from '../types/index.js';

export class LiveQuestionAdvisor {
  private anthropic: Anthropic;
  private state: InterviewState;
  private candidateCV: ParsedCV;
  private suggestionHistory: LiveQuestionSuggestion[] = [];

  // Debouncing to avoid suggestion spam
  private lastSuggestionTime: number = 0;
  private readonly SUGGESTION_COOLDOWN_MS = 15000; // 15 seconds minimum between suggestions

  private readonly COVERAGE_THRESHOLDS = {
    TECHNICAL: 0.40,
    BEHAVIORAL: 0.25,
    PROJECT_DEEP_DIVE: 0.20,
    CULTURAL: 0.15,
  };

  constructor(apiKey: string, candidateCV: ParsedCV, interviewPlan: InterviewPlan) {
    this.anthropic = new Anthropic({ apiKey });
    this.candidateCV = candidateCV;

    // Initialize interview state
    this.state = {
      startTime: Date.now(),
      currentMinute: 0,
      plan: interviewPlan,
      coverage: {
        technical: 0,
        behavioral: 0,
        projectDeepDive: 0,
        cultural: 0,
      },
      topicsCovered: new Set<string>(),
      questionsAsked: [],
      candidatePerformance: {
        technicalStrength: 5,
        communicationClarity: 5,
        enthusiasm: 5,
      },
      flags: {
        runningBehind: false,
        candidateStruggling: false,
        interviewerOffScript: false,
      },
    };
  }

  /**
   * Main entry point - call this whenever new transcript is available
   */
  async onTranscriptUpdate(
    newSegment: TranscriptSegment,
    fullTranscript: TranscriptSegment[]
  ): Promise<LiveQuestionSuggestion | null> {
    // Update current time
    this.state.currentMinute = Math.floor((Date.now() - this.state.startTime) / 60000);

    // Update state based on new segment
    this.updateStateFromSegment(newSegment, fullTranscript);

    // Check cooldown
    const now = Date.now();
    if (now - this.lastSuggestionTime < this.SUGGESTION_COOLDOWN_MS) {
      return null; // Too soon for another suggestion
    }

    // Run trigger detection
    const suggestion = await this.detectAndSuggest(newSegment, fullTranscript);

    if (suggestion) {
      this.lastSuggestionTime = now;
      this.suggestionHistory.push(suggestion);
      return suggestion;
    }

    return null;
  }

  /**
   * Detect triggers and generate suggestions
   */
  private async detectAndSuggest(
    newSegment: TranscriptSegment,
    fullTranscript: TranscriptSegment[]
  ): Promise<LiveQuestionSuggestion | null> {
    // Check various triggers in priority order

    // 1. Time checkpoint (every 15 minutes)
    if (this.state.currentMinute > 0 && this.state.currentMinute % 15 === 0) {
      const timeCheckSuggestion = await this.handleTimeCheckpoint(fullTranscript);
      if (timeCheckSuggestion) return timeCheckSuggestion;
    }

    // 2. Coverage gaps (high priority)
    const coverageGap = this.detectCoverageGaps();
    if (coverageGap) {
      const suggestion = await this.generateSuggestionForCoverageGap(coverageGap, fullTranscript);
      if (suggestion) return suggestion;
    }

    // 3. Weak area detected
    if (this.state.flags.candidateStruggling) {
      const weakAreaSuggestion = await this.generateSuggestionForWeakArea(newSegment, fullTranscript);
      if (weakAreaSuggestion) return weakAreaSuggestion;
    }

    // 4. Interesting answer (candidate said something worth probing)
    if (newSegment.speaker === 'candidate' && newSegment.text.length > 100) {
      const interestingSuggestion = await this.detectInterestingAnswer(newSegment, fullTranscript);
      if (interestingSuggestion) return interestingSuggestion;
    }

    // 5. Interview deviation
    if (this.state.flags.interviewerOffScript) {
      const deviationSuggestion = await this.handleDeviation(fullTranscript);
      if (deviationSuggestion) return deviationSuggestion;
    }

    return null;
  }

  /**
   * Update state based on new transcript segment
   */
  private updateStateFromSegment(segment: TranscriptSegment, fullTranscript: TranscriptSegment[]): void {
    // Add topics to covered set
    segment.topics.forEach((topic) => this.state.topicsCovered.add(topic));

    // Recalculate coverage
    this.updateCoverage(fullTranscript);

    // Update performance metrics
    this.updatePerformanceMetrics(segment, fullTranscript);

    // Update flags
    this.updateFlags(fullTranscript);
  }

  /**
   * Detect coverage gaps
   */
  private detectCoverageGaps(): string | null {
    const { technical, behavioral, projectDeepDive, cultural } = this.state.coverage;
    const { TECHNICAL, BEHAVIORAL, PROJECT_DEEP_DIVE, CULTURAL } = this.COVERAGE_THRESHOLDS;

    // Only flag gaps if we're past 25% of planned duration
    const progressRatio = this.state.currentMinute / this.state.plan.overview.totalDuration;
    if (progressRatio < 0.25) return null;

    if (technical < TECHNICAL * progressRatio) return 'technical';
    if (behavioral < BEHAVIORAL * progressRatio) return 'behavioral';
    if (projectDeepDive < PROJECT_DEEP_DIVE * progressRatio) return 'projectDeepDive';
    if (cultural < CULTURAL * progressRatio) return 'cultural';

    return null;
  }

  /**
   * Generate suggestion for coverage gap
   */
  private async generateSuggestionForCoverageGap(
    gapType: string,
    transcript: TranscriptSegment[]
  ): Promise<LiveQuestionSuggestion | null> {
    const prompt = `You are an interview advisor. The interview is ${this.state.currentMinute} minutes in.

COVERAGE GAP DETECTED: ${gapType}

Current coverage:
- Technical: ${(this.state.coverage.technical * 100).toFixed(0)}%
- Behavioral: ${(this.state.coverage.behavioral * 100).toFixed(0)}%
- Project Deep Dive: ${(this.state.coverage.projectDeepDive * 100).toFixed(0)}%
- Cultural: ${(this.state.coverage.cultural * 100).toFixed(0)}%

Candidate CV Summary:
${JSON.stringify(this.candidateCV.structured, null, 2)}

Recent transcript (last 5 exchanges):
${this.formatTranscript(transcript.slice(-5))}

Generate ONE targeted question to address the ${gapType} gap.

Return JSON:
{
  "question": "The question text",
  "category": "technical|behavioral|projectDeepDive|cultural",
  "priority": "high|medium|low",
  "reasoning": "Why this question addresses the gap",
  "expectedDuration": 5,
  "followUps": ["follow-up 1", "follow-up 2"]
}`;

    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }],
      });

      const text = response.content[0].type === 'text' ? response.content[0].text : '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;

      const parsed = JSON.parse(jsonMatch[0]);

      const question: Question = {
        id: `live_${Date.now()}`,
        category: parsed.category,
        question: parsed.question,
        context: {
          derivedFrom: 'live_coverage_gap',
          cvReference: `Addressing ${gapType} coverage gap`,
        },
        rationale: parsed.reasoning,
        followUps: parsed.followUps || [],
        evaluation: {
          whatToLookFor: ['Depth of knowledge', 'Practical experience'],
          redFlags: ['Vague answers', 'Lack of examples'],
          excellentAnswer: 'Concrete examples with measurable outcomes',
        },
        metadata: {
          difficulty: this.difficultyToNumber(this.state.plan.overview.difficulty),
          estimatedTime: parsed.expectedDuration || 5,
          priority: this.priorityToStandard(parsed.priority),
          tags: [gapType, 'coverage_gap'],
        },
      };

      const suggestion: LiveQuestionSuggestion = {
        id: `suggestion_${Date.now()}`,
        timestamp: Date.now(),
        trigger: 'coverage_gap',
        suggestedQuestion: question,
        urgency: 'when_convenient',
        reasoning: `${gapType} coverage is below target. Current: ${(this.state.coverage[gapType as keyof typeof this.state.coverage] * 100).toFixed(0)}%`,
        context: {
          relatedTranscript: this.formatTranscript(transcript.slice(-3)),
          topicArea: gapType,
          interviewPhase: this.getCurrentPhase(),
          minutesElapsed: this.state.currentMinute,
        },
        metadata: {
          confidence: 0.85,
        },
      };

      return suggestion;
    } catch (error) {
      console.error('Failed to generate coverage gap suggestion:', error);
      return null;
    }
  }

  /**
   * Generate suggestion for weak area
   */
  private async generateSuggestionForWeakArea(
    _segment: TranscriptSegment,
    transcript: TranscriptSegment[]
  ): Promise<LiveQuestionSuggestion | null> {
    const prompt = `You are an interview advisor. The candidate appears to be struggling.

Recent transcript:
${this.formatTranscript(transcript.slice(-5))}

Candidate performance:
- Technical Strength: ${this.state.candidatePerformance.technicalStrength}/10
- Communication Clarity: ${this.state.candidatePerformance.communicationClarity}/10
- Enthusiasm: ${this.state.candidatePerformance.enthusiasm}/10

Suggest an EASIER or PIVOT question to help the candidate recover confidence.

Return JSON:
{
  "question": "The question text",
  "category": "technical|behavioral|projectDeepDive|cultural",
  "priority": "high",
  "reasoning": "Why this helps the candidate",
  "expectedDuration": 3
}`;

    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 800,
        messages: [{ role: 'user', content: prompt }],
      });

      const text = response.content[0].type === 'text' ? response.content[0].text : '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;

      const parsed = JSON.parse(jsonMatch[0]);

      const question: Question = {
        id: `live_${Date.now()}`,
        category: parsed.category,
        question: parsed.question,
        context: {
          derivedFrom: 'live_weak_area',
          cvReference: 'Recovery question',
        },
        rationale: parsed.reasoning,
        followUps: [],
        evaluation: {
          whatToLookFor: ['Confidence recovery', 'Clear thinking'],
          redFlags: ['Continued struggle', 'Giving up'],
          excellentAnswer: 'Shows resilience and problem-solving approach',
        },
        metadata: {
          difficulty: 1,
          estimatedTime: parsed.expectedDuration || 3,
          priority: 'must_ask',
          tags: ['recovery', 'weak_area'],
        },
      };

      const suggestion: LiveQuestionSuggestion = {
        id: `suggestion_${Date.now()}`,
        timestamp: Date.now(),
        trigger: 'weak_area_detected',
        suggestedQuestion: question,
        urgency: 'immediate',
        reasoning: 'Candidate struggling - suggest easier question to rebuild confidence',
        context: {
          relatedTranscript: this.formatTranscript(transcript.slice(-2)),
          topicArea: 'recovery',
          interviewPhase: this.getCurrentPhase(),
          minutesElapsed: this.state.currentMinute,
        },
        metadata: {
          confidence: 0.75,
        },
      };

      return suggestion;
    } catch (error) {
      console.error('Failed to generate weak area suggestion:', error);
      return null;
    }
  }

  /**
   * Detect interesting answer worth probing
   */
  private async detectInterestingAnswer(
    segment: TranscriptSegment,
    transcript: TranscriptSegment[]
  ): Promise<LiveQuestionSuggestion | null> {
    // Use Claude to determine if this answer is worth a follow-up
    const prompt = `You are an interview advisor. Analyze this candidate response.

Candidate just said:
"${segment.text}"

Context (previous exchange):
${this.formatTranscript(transcript.slice(-3, -1))}

Is this response interesting enough to warrant a deep-dive follow-up question?
Consider:
- Did they mention a complex project?
- Did they hint at an interesting technical decision?
- Did they mention a challenge worth exploring?
- Did they reveal something unexpected?

If YES, generate a follow-up question. If NO, return empty object {}.

Return JSON:
{
  "isInteresting": true|false,
  "question": "Follow-up question",
  "reasoning": "Why this is worth exploring",
  "expectedDuration": 5
}`;

    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 600,
        messages: [{ role: 'user', content: prompt }],
      });

      const text = response.content[0].type === 'text' ? response.content[0].text : '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return null;

      const parsed = JSON.parse(jsonMatch[0]);

      if (!parsed.isInteresting) return null;

      const question: Question = {
        id: `live_${Date.now()}`,
        category: 'project_deep_dive',
        question: parsed.question,
        context: {
          derivedFrom: 'live_interesting_answer',
          transcriptReference: `Follow-up to: "${segment.text.substring(0, 100)}..."`,
        },
        rationale: parsed.reasoning,
        followUps: [],
        evaluation: {
          whatToLookFor: ['Depth of technical detail', 'Problem-solving approach'],
          redFlags: ['Surface-level understanding', 'Inconsistencies'],
          excellentAnswer: 'Detailed technical explanation with lessons learned',
        },
        metadata: {
          difficulty: this.difficultyToNumber(this.state.plan.overview.difficulty),
          estimatedTime: parsed.expectedDuration || 5,
          priority: 'should_ask',
          tags: ['follow_up', 'deep_dive'],
        },
      };

      const suggestion: LiveQuestionSuggestion = {
        id: `suggestion_${Date.now()}`,
        timestamp: Date.now(),
        trigger: 'interesting_answer',
        suggestedQuestion: question,
        urgency: 'when_convenient',
        reasoning: parsed.reasoning,
        context: {
          relatedTranscript: segment.text,
          topicArea: segment.topics[0] || 'general',
          interviewPhase: this.getCurrentPhase(),
          minutesElapsed: this.state.currentMinute,
        },
        metadata: {
          confidence: 0.70,
        },
      };

      return suggestion;
    } catch (error) {
      console.error('Failed to detect interesting answer:', error);
      return null;
    }
  }

  /**
   * Handle time checkpoint
   */
  private async handleTimeCheckpoint(_transcript: TranscriptSegment[]): Promise<LiveQuestionSuggestion | null> {
    const targetDuration = this.state.plan.overview.totalDuration;
    const percentComplete = (this.state.currentMinute / targetDuration) * 100;

    // Check if we're on track
    const expectedCoverage = percentComplete / 100;
    const actualCoverage =
      (this.state.coverage.technical +
        this.state.coverage.behavioral +
        this.state.coverage.projectDeepDive +
        this.state.coverage.cultural) /
      4;

    if (actualCoverage < expectedCoverage * 0.7) {
      // We're falling behind
      this.state.flags.runningBehind = true;

      const suggestion: LiveQuestionSuggestion = {
        id: `suggestion_${Date.now()}`,
        timestamp: Date.now(),
        trigger: 'time_checkpoint',
        suggestedQuestion: {
          id: `checkpoint_${Date.now()}`,
          category: 'behavioral',
          question: `We're ${this.state.currentMinute} minutes in. Let's move to the next topic to ensure we cover all areas.`,
          context: {
            derivedFrom: 'time_checkpoint',
            cvReference: 'N/A',
          },
          rationale: 'Time management - need to accelerate',
          followUps: [],
          evaluation: {
            whatToLookFor: ['Transition readiness'],
            redFlags: [],
            excellentAnswer: 'Smooth transition to next topic',
          },
          metadata: {
            difficulty: this.difficultyToNumber(this.state.plan.overview.difficulty),
            estimatedTime: 1,
            priority: 'must_ask',
            tags: ['time_management', 'transition'],
          },
        },
        urgency: 'immediate',
        reasoning: `Interview is ${percentComplete.toFixed(0)}% complete but only ${(actualCoverage * 100).toFixed(0)}% coverage achieved. Need to accelerate.`,
        context: {
          relatedTranscript: '',
          topicArea: 'time_management',
          interviewPhase: this.getCurrentPhase(),
          minutesElapsed: this.state.currentMinute,
        },
        metadata: {
          confidence: 0.90,
        },
      };

      return suggestion;
    }

    return null;
  }

  /**
   * Handle interview deviation
   */
  private async handleDeviation(_transcript: TranscriptSegment[]): Promise<LiveQuestionSuggestion | null> {
    const suggestion: LiveQuestionSuggestion = {
      id: `suggestion_${Date.now()}`,
      timestamp: Date.now(),
      trigger: 'deviation_detected',
      suggestedQuestion: {
        id: `deviation_${Date.now()}`,
        category: 'behavioral',
        question: 'Let me bring us back to the planned topics. Tell me about...',
        context: {
          derivedFrom: 'deviation_detected',
          cvReference: 'N/A',
        },
        rationale: 'Interview has deviated from plan',
        followUps: [],
        evaluation: {
          whatToLookFor: ['Return to planned topics'],
          redFlags: [],
          excellentAnswer: 'Smooth redirection to interview plan',
        },
        metadata: {
          difficulty: this.difficultyToNumber(this.state.plan.overview.difficulty),
          estimatedTime: 2,
          priority: 'should_ask',
          tags: ['course_correction'],
        },
      },
      urgency: 'when_convenient',
      reasoning: 'Interview has gone off-script. Consider redirecting to planned areas.',
      context: {
        relatedTranscript: '',
        topicArea: 'course_correction',
        interviewPhase: this.getCurrentPhase(),
        minutesElapsed: this.state.currentMinute,
      },
      metadata: {
        confidence: 0.65,
      },
    };

    return suggestion;
  }

  /**
   * Update coverage metrics based on transcript
   */
  private updateCoverage(transcript: TranscriptSegment[]): void {
    const recentSegments = transcript.slice(-10);

    let technicalCount = 0;
    let behavioralCount = 0;
    let projectCount = 0;
    let culturalCount = 0;

    recentSegments.forEach((seg) => {
      seg.topics.forEach((topic) => {
        const lower = topic.toLowerCase();
        if (/(tech|code|algorithm|system|architecture|database|api)/.test(lower)) technicalCount++;
        if (/(behavior|team|conflict|leadership|communication)/.test(lower)) behavioralCount++;
        if (/(project|built|designed|implemented|deployed)/.test(lower)) projectCount++;
        if (/(culture|values|motivation|goals|work-life)/.test(lower)) culturalCount++;
      });
    });

    const total = technicalCount + behavioralCount + projectCount + culturalCount || 1;

    // Smooth update (moving average)
    const alpha = 0.3;
    this.state.coverage.technical = this.state.coverage.technical * (1 - alpha) + (technicalCount / total) * alpha;
    this.state.coverage.behavioral = this.state.coverage.behavioral * (1 - alpha) + (behavioralCount / total) * alpha;
    this.state.coverage.projectDeepDive =
      this.state.coverage.projectDeepDive * (1 - alpha) + (projectCount / total) * alpha;
    this.state.coverage.cultural = this.state.coverage.cultural * (1 - alpha) + (culturalCount / total) * alpha;
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(segment: TranscriptSegment, _transcript: TranscriptSegment[]): void {
    if (segment.speaker !== 'candidate') return;

    // Communication clarity - based on length and structure
    const clarity = segment.text.length > 200 && segment.text.length < 800 ? 7 : 5;

    // Sentiment analysis
    const enthusiasm = segment.sentiment === 'positive' ? 8 : segment.sentiment === 'negative' ? 3 : 5;

    // Technical strength - count technical terms
    const technicalTerms = /(algorithm|architecture|database|api|system|design|code|optimize|scale)/gi;
    const matches = segment.text.match(technicalTerms);
    const technicalStrength = matches ? Math.min(10, 5 + matches.length) : 5;

    // Smooth update
    const alpha = 0.2;
    this.state.candidatePerformance.communicationClarity =
      this.state.candidatePerformance.communicationClarity * (1 - alpha) + clarity * alpha;
    this.state.candidatePerformance.enthusiasm =
      this.state.candidatePerformance.enthusiasm * (1 - alpha) + enthusiasm * alpha;
    this.state.candidatePerformance.technicalStrength =
      this.state.candidatePerformance.technicalStrength * (1 - alpha) + technicalStrength * alpha;
  }

  /**
   * Update warning flags
   */
  private updateFlags(transcript: TranscriptSegment[]): void {
    // Check if candidate is struggling (low scores)
    const avgPerformance =
      (this.state.candidatePerformance.technicalStrength +
        this.state.candidatePerformance.communicationClarity +
        this.state.candidatePerformance.enthusiasm) /
      3;

    this.state.flags.candidateStruggling = avgPerformance < 4.5;

    // Check if interviewer is off script
    const recentInterviewerSegments = transcript.slice(-10).filter((s) => s.speaker === 'interviewer');

    const expectedTopics = new Set(['technical', 'behavioral', 'project', 'cultural']);
    const actualTopics = new Set<string>();
    recentInterviewerSegments.forEach((s) => s.topics.forEach((t) => actualTopics.add(t)));

    const onScript = Array.from(expectedTopics).some((t) => actualTopics.has(t));
    this.state.flags.interviewerOffScript = !onScript && transcript.length > 5;

    // Check if running behind
    const expectedProgress = this.state.currentMinute / this.state.plan.overview.totalDuration;
    const actualProgress =
      (this.state.coverage.technical +
        this.state.coverage.behavioral +
        this.state.coverage.projectDeepDive +
        this.state.coverage.cultural) /
      4;

    this.state.flags.runningBehind = actualProgress < expectedProgress * 0.7;
  }

  /**
   * Get current interview phase
   */
  private getCurrentPhase(): string {
    if (!this.state.plan.phases || this.state.plan.phases.length === 0) {
      return 'general';
    }

    let elapsed = 0;
    for (const phase of this.state.plan.phases) {
      elapsed += phase.duration;
      if (this.state.currentMinute <= elapsed) {
        return phase.name;
      }
    }

    return this.state.plan.phases[this.state.plan.phases.length - 1].name;
  }

  /**
   * Format transcript for prompts
   */
  private formatTranscript(segments: TranscriptSegment[]): string {
    return segments
      .map((s) => {
        const speaker = s.speaker === 'interviewer' ? 'Interviewer' : 'Candidate';
        return `${speaker}: ${s.text}`;
      })
      .join('\n\n');
  }

  // Public API methods

  /**
   * Get current interview state
   */
  getState(): InterviewState {
    return { ...this.state };
  }

  /**
   * Get suggestion history
   */
  getSuggestionHistory(): LiveQuestionSuggestion[] {
    return [...this.suggestionHistory];
  }

  /**
   * Mark a suggestion as asked
   */
  markSuggestionAsked(suggestionId: string): void {
    const suggestion = this.suggestionHistory.find((s) => s.id === suggestionId);
    if (suggestion) {
      suggestion.metadata.asked = true;
      this.state.questionsAsked.push(suggestion.suggestedQuestion);
    }
  }

  /**
   * Mark a suggestion as dismissed
   */
  markSuggestionDismissed(suggestionId: string): void {
    const suggestion = this.suggestionHistory.find((s) => s.id === suggestionId);
    if (suggestion) {
      suggestion.metadata.dismissed = true;
    }
  }

  /**
   * Provide feedback on suggestion effectiveness
   */
  rateSuggestionEffectiveness(suggestionId: string, rating: number): void {
    const suggestion = this.suggestionHistory.find((s) => s.id === suggestionId);
    if (suggestion) {
      suggestion.metadata.effectiveness = Math.max(0, Math.min(10, rating));
    }
  }

  /**
   * Convert difficulty level to number
   */
  private difficultyToNumber(difficulty: 'foundational' | 'intermediate' | 'advanced' | 'expert'): 1 | 2 | 3 | 4 | 5 {
    const map = {
      foundational: 1,
      intermediate: 2,
      advanced: 4,
      expert: 5,
    };
    return map[difficulty] as 1 | 2 | 3 | 4 | 5;
  }

  /**
   * Convert priority to standard format
   */
  private priorityToStandard(priority: string): 'must_ask' | 'should_ask' | 'optional' {
    if (priority === 'high') return 'must_ask';
    if (priority === 'medium') return 'should_ask';
    return 'optional';
  }
}
