/**
 * Transcript Analyzer - Analyzes previous interview transcripts to identify topics covered,
 * gaps, and areas needing follow-up
 */

import { InterviewTranscript } from '../types/index.js';

export interface TranscriptAnalysis {
  topicsCovered: string[];
  areasOfStrength: string[];
  areasOfWeakness: string[];
  gapsToExplore: string[];
  recommendedFollowUps: string[];
  summary: string;
}

export class TranscriptAnalyzer {
  /**
   * Analyze an interview transcript
   * @param transcript - Previous interview transcript
   * @returns Analysis with topics covered and recommendations
   */
  analyzeTranscript(transcript: InterviewTranscript): TranscriptAnalysis {
    const topicsCovered = this.extractTopics(transcript);
    const areasOfStrength = this.identifyStrengths(transcript);
    const areasOfWeakness = this.identifyWeaknesses(transcript);
    const gapsToExplore = this.identifyGaps(transcript, topicsCovered);
    const recommendedFollowUps = this.generateFollowUps(transcript, areasOfWeakness);
    const summary = this.generateSummary(transcript);

    return {
      topicsCovered,
      areasOfStrength,
      areasOfWeakness,
      gapsToExplore,
      recommendedFollowUps,
      summary,
    };
  }

  /**
   * Extract topics discussed in the transcript
   */
  private extractTopics(transcript: InterviewTranscript): string[] {
    const topics = new Set<string>();

    // Add metadata topics if available
    if (transcript.metadata?.topicsCovered) {
      transcript.metadata.topicsCovered.forEach((topic) => topics.add(topic));
    }

    // Extract topics from exchanges using keyword matching
    const allText = transcript.exchanges.map((e) => e.text.toLowerCase()).join(' ');

    // Common technical topics
    const technicalTopics = [
      'python',
      'javascript',
      'java',
      'react',
      'node',
      'machine learning',
      'data science',
      'sql',
      'database',
      'api',
      'cloud',
      'aws',
      'docker',
      'kubernetes',
      'microservices',
      'testing',
      'ci/cd',
    ];

    // Common behavioral topics
    const behavioralTopics = [
      'leadership',
      'teamwork',
      'communication',
      'problem solving',
      'conflict resolution',
      'project management',
      'mentoring',
    ];

    [...technicalTopics, ...behavioralTopics].forEach((topic) => {
      if (allText.includes(topic.toLowerCase())) {
        topics.add(topic);
      }
    });

    return Array.from(topics);
  }

  /**
   * Identify candidate's areas of strength based on interview performance
   */
  private identifyStrengths(transcript: InterviewTranscript): string[] {
    const strengths: string[] = [];

    // Check performance metrics
    const performance = transcript.metadata?.candidatePerformance;
    if (performance) {
      if (performance.technical && performance.technical >= 7) {
        strengths.push('Strong technical knowledge');
      }
      if (performance.communication && performance.communication >= 7) {
        strengths.push('Excellent communication skills');
      }
      if (performance.problemSolving && performance.problemSolving >= 7) {
        strengths.push('Strong problem-solving abilities');
      }
    }

    // Analyze response quality (simple heuristic: longer, detailed responses)
    const candidateResponses = transcript.exchanges.filter((e) => e.speaker === 'candidate');

    if (candidateResponses.length > 0) {
      const avgResponseLength =
        candidateResponses.reduce((sum, r) => sum + r.text.length, 0) / candidateResponses.length;

      if (avgResponseLength > 200) {
        strengths.push('Provides detailed, thorough responses');
      }
    }

    return strengths;
  }

  /**
   * Identify areas where candidate struggled
   */
  private identifyWeaknesses(transcript: InterviewTranscript): string[] {
    const weaknesses: string[] = [];

    // Check performance metrics
    const performance = transcript.metadata?.candidatePerformance;
    if (performance) {
      if (performance.technical && performance.technical < 5) {
        weaknesses.push('Technical depth needs probing');
      }
      if (performance.communication && performance.communication < 5) {
        weaknesses.push('Communication clarity could be improved');
      }
      if (performance.problemSolving && performance.problemSolving < 5) {
        weaknesses.push('Problem-solving approach needs exploration');
      }
    }

    // Look for indicators of uncertainty in responses
    const candidateResponses = transcript.exchanges.filter((e) => e.speaker === 'candidate');
    const uncertaintyIndicators = candidateResponses.filter(
      (r) =>
        r.text.toLowerCase().includes("i'm not sure") ||
        r.text.toLowerCase().includes("i don't know") ||
        r.text.toLowerCase().includes('not familiar with')
    );

    if (uncertaintyIndicators.length > 2) {
      weaknesses.push('Multiple knowledge gaps identified');
    }

    return weaknesses;
  }

  /**
   * Identify gaps that should be explored
   */
  private identifyGaps(_transcript: InterviewTranscript, topicsCovered: string[]): string[] {
    const gaps: string[] = [];

    // Common important areas
    const importantAreas = [
      'System design',
      'Scalability',
      'Team collaboration',
      'Conflict resolution',
      'Technical leadership',
      'Code quality',
      'Testing strategy',
    ];

    importantAreas.forEach((area) => {
      const isCovered = topicsCovered.some((topic) => area.toLowerCase().includes(topic.toLowerCase()));
      if (!isCovered) {
        gaps.push(area);
      }
    });

    return gaps;
  }

  /**
   * Generate recommended follow-up questions
   */
  private generateFollowUps(transcript: InterviewTranscript, weaknesses: string[]): string[] {
    const followUps: string[] = [];

    // Generate follow-ups based on weaknesses
    if (weaknesses.some((w) => w.includes('technical'))) {
      followUps.push('Probe deeper into technical implementation details');
    }

    if (weaknesses.some((w) => w.includes('communication'))) {
      followUps.push('Ask for more specific examples with clear explanations');
    }

    if (weaknesses.some((w) => w.includes('problem-solving'))) {
      followUps.push('Present scenario-based questions to assess approach');
    }

    // Look for incomplete answers (very short responses to complex questions)
    const exchanges = transcript.exchanges;
    for (let i = 0; i < exchanges.length - 1; i++) {
      if (exchanges[i].speaker === 'interviewer' && exchanges[i + 1].speaker === 'candidate') {
        const questionLength = exchanges[i].text.length;
        const answerLength = exchanges[i + 1].text.length;

        // If complex question (long) got very short answer
        if (questionLength > 100 && answerLength < 50) {
          followUps.push('Revisit questions that received brief answers for more depth');
          break;
        }
      }
    }

    return followUps;
  }

  /**
   * Generate a summary of the transcript
   */
  private generateSummary(transcript: InterviewTranscript): string {
    const duration = transcript.duration;
    const candidateResponseCount = transcript.exchanges.filter((e) => e.speaker === 'candidate').length;

    let summary = `${duration}-minute interview with ${candidateResponseCount} candidate responses. `;

    if (transcript.metadata?.topicsCovered && transcript.metadata.topicsCovered.length > 0) {
      summary += `Covered: ${transcript.metadata.topicsCovered.join(', ')}. `;
    }

    const performance = transcript.metadata?.candidatePerformance;
    if (performance) {
      const scores = [performance.technical, performance.communication, performance.problemSolving].filter(
        (s) => s !== undefined
      ) as number[];

      if (scores.length > 0) {
        const avgScore = scores.reduce((sum, s) => sum + s, 0) / scores.length;
        if (avgScore >= 7) {
          summary += 'Overall strong performance.';
        } else if (avgScore >= 5) {
          summary += 'Moderate performance with room for deeper exploration.';
        } else {
          summary += 'Performance indicates need for thorough follow-up.';
        }
      }
    }

    return summary;
  }
}
