/**
 * Red Flag Detector - Identifies concerning patterns in candidate CVs
 */

import Anthropic from '@anthropic-ai/sdk';
import { differenceInMonths, parseISO, isValid } from 'date-fns';
import { CVRedFlags, RedFlag, RedFlagType, RedFlagSeverity } from '../types/redFlags.js';
import { ParsedCV } from '../types/index.js';

export class RedFlagDetector {
  private anthropic: Anthropic;

  private readonly THRESHOLDS = {
    MAX_AVERAGE_TENURE_MONTHS: 18,
    MIN_GAP_MONTHS: 6,
    MAX_SKILLS_CLAIMED: 25,
    MIN_QUANTIFIED_ACHIEVEMENTS: 2,
    PROGRESSION_EXPECTED_YEARS: 3,
  };

  constructor(apiKey: string) {
    this.anthropic = new Anthropic({ apiKey });
  }

  /**
   * Main entry point - analyze CV for red flags
   */
  async detectRedFlags(cv: ParsedCV): Promise<CVRedFlags> {
    const flags: RedFlag[] = [];

    // Run all detection methods
    flags.push(...this.detectJobHopping(cv));
    flags.push(...this.detectEmploymentGaps(cv));
    flags.push(...this.detectSkillExaggeration(cv));
    flags.push(...this.detectMissingAchievements(cv));
    flags.push(...this.detectCareerProgression(cv));
    flags.push(...this.detectTitleInflation(cv));

    // Use Claude for nuanced analysis
    const claudeFlags = await this.detectWithClaude(cv);
    flags.push(...claudeFlags);

    const uniqueFlags = this.deduplicateFlags(flags);
    const sortedFlags = this.sortBySeverity(uniqueFlags);
    const overallSeverity = this.calculateOverallSeverity(sortedFlags);
    const priorityFlags = sortedFlags.slice(0, 3);

    return {
      candidateName: cv.structured.name || 'Unknown',
      analyzedAt: new Date().toISOString(),
      flags: sortedFlags,
      overallSeverity,
      summary: this.generateSummary(sortedFlags),
      recommendedAction: this.getRecommendedAction(overallSeverity, sortedFlags),
      priorityFlags,
    };
  }

  private detectJobHopping(cv: ParsedCV): RedFlag[] {
    const flags: RedFlag[] = [];
    const experience = cv.structured.experience;

    if (experience.length < 2) return flags;

    let totalMonths = 0;
    const tenures: number[] = [];

    experience.forEach((exp) => {
      const months = this.calculateTenureMonths(exp.startDate, exp.endDate);
      tenures.push(months);
      totalMonths += months;
    });

    const avgTenure = totalMonths / experience.length;

    if (avgTenure < this.THRESHOLDS.MAX_AVERAGE_TENURE_MONTHS) {
      const shortStints = experience.filter((_, i) => tenures[i] < 12);

      flags.push({
        id: `flag_${Date.now()}_job_hopping`,
        type: 'frequent_job_hopping',
        severity: avgTenure < 10 ? 'high' : 'medium',
        evidence: `${experience.length} jobs in ${Math.floor(totalMonths / 12)} years (average ${avgTenure.toFixed(1)} months per role)`,
        analysis: `Candidate has changed roles frequently. ${shortStints.length} roles lasted less than 1 year. This may indicate commitment issues, poor cultural fit, or external factors.`,
        suggestedQuestion: `I notice you've changed roles ${experience.length} times in ${Math.floor(totalMonths / 12)} years. What were you looking for that you weren't finding in these positions?`,
        alternativeQuestions: [
          'Walk me through your career path and what led to each transition.',
          'What would make this role different in terms of longevity?',
        ],
        confidence: 0.85,
        mitigatingFactors: this.findJobHoppingMitigations(cv),
        category: 'career_pattern',
      });
    }

    return flags;
  }

  private detectEmploymentGaps(cv: ParsedCV): RedFlag[] {
    const flags: RedFlag[] = [];
    const experience = cv.structured.experience;

    if (experience.length < 2) return flags;

    const sortedExp = [...experience].sort((a, b) => {
      const dateA = this.parseDate(a.endDate);
      const dateB = this.parseDate(b.endDate);
      return dateB.getTime() - dateA.getTime();
    });

    for (let i = 0; i < sortedExp.length - 1; i++) {
      const current = sortedExp[i];
      const next = sortedExp[i + 1];

      const currentEnd = this.parseDate(current.endDate);
      const nextStart = this.parseDate(next.startDate);

      const gapMonths = Math.abs(differenceInMonths(currentEnd, nextStart));

      if (gapMonths >= this.THRESHOLDS.MIN_GAP_MONTHS) {
        flags.push({
          id: `flag_${Date.now()}_gap_${i}`,
          type: 'employment_gap',
          severity: gapMonths > 12 ? 'high' : 'medium',
          evidence: `${gapMonths}-month gap between ${next.company} (ended ${next.endDate}) and ${current.company} (started ${current.startDate})`,
          analysis: `Unexplained employment gap. Could be: job search, education, personal reasons, or termination.`,
          suggestedQuestion: `I notice there's a ${gapMonths}-month gap between ${next.company} and ${current.company}. What were you focused on during that time?`,
          alternativeQuestions: [
            'Tell me about your career timeline and any periods between roles.',
            'What did you work on during your time between positions?',
          ],
          confidence: 0.80,
          category: 'career_pattern',
        });
      }
    }

    return flags;
  }

  private detectSkillExaggeration(cv: ParsedCV): RedFlag[] {
    const flags: RedFlag[] = [];
    const skills = cv.structured.skills;

    const allSkills = [...skills.technical, ...skills.soft, ...skills.languages, ...skills.certifications];

    if (allSkills.length > this.THRESHOLDS.MAX_SKILLS_CLAIMED) {
      flags.push({
        id: `flag_${Date.now()}_skill_count`,
        type: 'skill_exaggeration',
        severity: 'medium',
        evidence: `Lists ${allSkills.length} total skills (${skills.technical.length} technical)`,
        analysis: `Very high number of claimed skills. May indicate resume keyword stuffing or surface-level familiarity claimed as expertise.`,
        suggestedQuestion: `Your CV lists ${skills.technical.length} technical skills. Rank your top 3-5 where you're truly expert-level.`,
        alternativeQuestions: [
          'Which technical skills have you used in production recently?',
          'If you could keep only 5 skills, which would they be and why?',
        ],
        confidence: 0.70,
        category: 'skills',
      });
    }

    return flags;
  }

  private detectMissingAchievements(cv: ParsedCV): RedFlag[] {
    const flags: RedFlag[] = [];
    const experience = cv.structured.experience;

    const jobsWithoutMetrics = experience.filter((exp) => {
      const metricsCount = exp.achievements.filter((ach) =>
        /\d+%|\d+x|reduced|increased|improved|saved|\$\d+/i.test(ach)
      ).length;

      return metricsCount < this.THRESHOLDS.MIN_QUANTIFIED_ACHIEVEMENTS;
    });

    if (jobsWithoutMetrics.length >= experience.length / 2) {
      flags.push({
        id: `flag_${Date.now()}_no_metrics`,
        type: 'missing_achievements',
        severity: 'medium',
        evidence: `${jobsWithoutMetrics.length} of ${experience.length} roles lack quantified achievements`,
        analysis: 'Resume is task-focused rather than achievement-focused. No metrics showing measurable impact.',
        suggestedQuestion: 'Tell me about your biggest professional achievement and quantify the impact.',
        alternativeQuestions: [
          'How do you measure success in your work? Give an example.',
          'What metrics improved as a result of your work at [company]?',
        ],
        confidence: 0.75,
        category: 'experience_quality',
      });
    }

    return flags;
  }

  private detectCareerProgression(cv: ParsedCV): RedFlag[] {
    const flags: RedFlag[] = [];
    const experience = cv.structured.experience;
    const years = cv.metadata.yearsOfExperience;

    if (years < 3 || experience.length < 3) return flags;

    const titles = experience.map((e) => e.title.toLowerCase());
    const hasProgression = this.detectsTitleProgression(titles);

    if (!hasProgression && years >= this.THRESHOLDS.PROGRESSION_EXPECTED_YEARS) {
      flags.push({
        id: `flag_${Date.now()}_no_progression`,
        type: 'lack_of_progression',
        severity: 'medium',
        evidence: `${years} years but no clear progression. Titles: ${experience.slice(0, 3).map((e) => e.title).join(' → ')}`,
        analysis: 'No clear upward trajectory. May indicate performance ceiling or preference for IC work.',
        suggestedQuestion: 'Your career has stayed at a similar level. Is that intentional, or have you sought growth?',
        alternativeQuestions: [
          'What does career growth look like to you?',
          'Tell me about a time you pushed for promotion.',
        ],
        confidence: 0.60,
        mitigatingFactors: ['Some prefer IC track', 'Startup titles vary'],
        category: 'career_pattern',
      });
    }

    return flags;
  }

  private detectTitleInflation(cv: ParsedCV): RedFlag[] {
    const flags: RedFlag[] = [];
    const experience = cv.structured.experience;

    experience.forEach((exp) => {
      const isSeniorTitle = /senior|lead|principal|staff|director|vp|chief/i.test(exp.title);
      const hasJuniorResponsibilities = this.hasJuniorResponsibilities(exp.responsibilities);

      if (isSeniorTitle && hasJuniorResponsibilities) {
        flags.push({
          id: `flag_${Date.now()}_title_${exp.company}`,
          type: 'title_inflation',
          severity: 'medium',
          evidence: `Title "${exp.title}" at ${exp.company}, but responsibilities seem junior-level`,
          analysis: 'Senior title but individual contributor responsibilities without leadership mentioned.',
          suggestedQuestion: `Your title at ${exp.company} was "${exp.title}". Tell me about your scope - team size and strategic decisions.`,
          alternativeQuestions: [
            'What made your role "senior" vs non-senior versions?',
            'Walk me through a strategic decision you made.',
          ],
          confidence: 0.65,
          mitigatingFactors: ['Startups give inflated titles'],
          category: 'experience_quality',
        });
      }
    });

    return flags;
  }

  private async detectWithClaude(cv: ParsedCV): Promise<RedFlag[]> {
    const prompt = `Analyze this CV for red flags:

${JSON.stringify(cv.structured, null, 2)}

Find subtle concerns not caught by rules. Return JSON array (max 3):
[
  {
    "type": "unexplained_career_change",
    "severity": "medium",
    "evidence": "Quote from CV",
    "analysis": "Why concerning",
    "suggestedQuestion": "Question to ask",
    "confidence": 0.75
  }
]

Empty array if no flags: []`;

    try {
      const response = await this.anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        messages: [{ role: 'user', content: prompt }],
      });

      const text = response.content[0].type === 'text' ? response.content[0].text : '';
      const jsonMatch = text.match(/\[[\s\S]*\]/);

      if (!jsonMatch) return [];

      const parsed = JSON.parse(jsonMatch[0]);

      return parsed.map((flag: any, i: number) => ({
        id: `flag_claude_${Date.now()}_${i}`,
        type: flag.type as RedFlagType,
        severity: flag.severity,
        evidence: flag.evidence,
        analysis: flag.analysis,
        suggestedQuestion: flag.suggestedQuestion,
        alternativeQuestions: [],
        confidence: flag.confidence,
        category: 'career_pattern' as const,
      }));
    } catch (error) {
      console.error('Claude detection failed:', error);
      return [];
    }
  }

  // Helper methods
  private calculateTenureMonths(startDate: string, endDate: string): number {
    const start = this.parseDate(startDate);
    const end = endDate.toLowerCase() === 'present' ? new Date() : this.parseDate(endDate);
    return Math.abs(differenceInMonths(end, start));
  }

  private parseDate(dateStr: string): Date {
    if (dateStr.toLowerCase() === 'present') return new Date();

    const isoDate = parseISO(dateStr);
    if (isValid(isoDate)) return isoDate;

    const monthYear = /^(\w+)\s+(\d{4})$/.exec(dateStr);
    if (monthYear) return new Date(`${monthYear[1]} 1, ${monthYear[2]}`);

    const year = parseInt(dateStr);
    if (!isNaN(year)) return new Date(year, 0, 1);

    return new Date();
  }

  private findJobHoppingMitigations(cv: ParsedCV): string[] {
    const mitigations: string[] = [];

    const hasContractWork = cv.structured.experience.some((exp) => /contract|consultant|freelance/i.test(exp.title));
    if (hasContractWork) mitigations.push('Includes contract/consulting work');

    const hasStartupExp = cv.structured.experience.some((exp) => /startup|founder|early-stage/i.test(exp.company));
    if (hasStartupExp) mitigations.push('Startup experience - higher turnover normal');

    return mitigations;
  }

  private hasJuniorResponsibilities(responsibilities: string[]): boolean {
    const juniorKeywords = ['assist', 'support', 'help', 'participate', 'write code', 'fix bugs'];
    const seniorKeywords = ['lead', 'architect', 'design', 'mentor', 'strategy', 'own', 'drive'];

    const juniorCount = responsibilities.filter((r) => juniorKeywords.some((kw) => r.toLowerCase().includes(kw))).length;
    const seniorCount = responsibilities.filter((r) => seniorKeywords.some((kw) => r.toLowerCase().includes(kw))).length;

    return juniorCount > seniorCount;
  }

  private detectsTitleProgression(titles: string[]): boolean {
    const levels = titles.map((t) => this.getTitleLevel(t));
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1]) return true;
    }
    return false;
  }

  private getTitleLevel(title: string): number {
    const lower = title.toLowerCase();
    if (/intern|trainee/.test(lower)) return 1;
    if (/junior|associate|entry/.test(lower)) return 2;
    if (/^(?!senior|lead|staff|principal).*(engineer|developer|analyst)/.test(lower)) return 3;
    if (/senior|lead/.test(lower)) return 4;
    if (/staff|principal/.test(lower)) return 5;
    if (/director|vp|head/.test(lower)) return 6;
    if (/chief|cto|ceo/.test(lower)) return 7;
    return 3;
  }

  private deduplicateFlags(flags: RedFlag[]): RedFlag[] {
    const seen = new Set<string>();
    return flags.filter((flag) => {
      const key = `${flag.type}_${flag.evidence}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private sortBySeverity(flags: RedFlag[]): RedFlag[] {
    const order: Record<RedFlagSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    return [...flags].sort((a, b) => order[a.severity] - order[b.severity]);
  }

  private calculateOverallSeverity(flags: RedFlag[]): RedFlagSeverity {
    if (flags.length === 0) return 'low';
    if (flags.some((f) => f.severity === 'critical')) return 'critical';

    const highCount = flags.filter((f) => f.severity === 'high').length;
    if (highCount >= 2) return 'high';
    if (highCount === 1) return 'medium';

    const mediumCount = flags.filter((f) => f.severity === 'medium').length;
    if (mediumCount >= 3) return 'medium';

    return 'low';
  }

  private generateSummary(flags: RedFlag[]): string {
    if (flags.length === 0) {
      return 'No significant red flags detected. Candidate has a solid, consistent background.';
    }

    const topFlags = flags
      .slice(0, 3)
      .map((f) => f.type.replace(/_/g, ' '));
    return `${flags.length} potential concerns identified. Primary issues: ${topFlags.join(', ')}. Recommend probing these areas during interview.`;
  }

  private getRecommendedAction(severity: RedFlagSeverity, _flags: RedFlag[]): string {
    const actions: Record<RedFlagSeverity, string> = {
      critical: 'RECOMMEND: Do not proceed without addressing critical concerns. Schedule preliminary call first.',
      high: 'RECOMMEND: Proceed but dedicate 25-30% of interview time to probing flagged areas.',
      medium: 'RECOMMEND: Standard process. Allocate 15-20 minutes to address concerns.',
      low: 'RECOMMEND: Standard process. Minor concerns can be addressed organically.',
    };

    return actions[severity];
  }
}
