/**
 * CV Analyzer - Uses Claude to extract structured information from raw CV text
 */

import Anthropic from '@anthropic-ai/sdk';
import { ParsedCV, StructuredCV, CVMetadata, QuestionGenerationError } from '../types/index.js';

export class CVAnalyzer {
  private anthropic: Anthropic;
  private model: string;
  private maxTokens: number;

  constructor(apiKey: string, model = 'claude-sonnet-4-20250514', maxTokens = 2048) {
    this.anthropic = new Anthropic({ apiKey });
    this.model = model;
    this.maxTokens = maxTokens;
  }

  /**
   * Analyze raw CV text and extract structured data
   * @param rawText - Raw text extracted from CV
   * @returns Parsed CV with structured data and metadata
   */
  async analyzeCVText(rawText: string): Promise<ParsedCV> {
    try {
      const prompt = this.buildAnalysisPrompt(rawText);
      const response = await this.callClaude(prompt);
      const structured = this.parseStructuredResponse(response);

      // Extract metadata from structured data
      const metadata = this.extractMetadata(structured);

      return {
        rawText,
        structured,
        metadata,
      };
    } catch (error) {
      if (error instanceof QuestionGenerationError) {
        throw error;
      }

      throw new QuestionGenerationError(
        `Failed to analyze CV: ${(error as Error).message}`,
        'CLAUDE_API_ERROR',
        { error }
      );
    }
  }

  /**
   * Build the analysis prompt for Claude
   */
  private buildAnalysisPrompt(rawText: string): string {
    return `You are an expert CV/resume parser. Extract structured information from this CV text and return it as valid JSON.

CV TEXT:
${rawText}

Extract and return ONLY valid JSON (no markdown code blocks, no preamble) with this exact structure:
{
  "name": "Full name or null if not found",
  "email": "email@example.com or null",
  "phone": "phone number or null",
  "summary": "Professional summary/objective or null",
  "experience": [
    {
      "company": "Company name",
      "title": "Job title",
      "startDate": "YYYY-MM format",
      "endDate": "YYYY-MM or Present",
      "duration": "X years Y months (calculate this)",
      "responsibilities": ["List of key responsibilities"],
      "achievements": ["List of achievements with metrics if available"],
      "technologies": ["Technologies, tools, frameworks mentioned"]
    }
  ],
  "education": [
    {
      "institution": "School name",
      "degree": "Degree type (BS, MS, PhD, etc.)",
      "field": "Field of study",
      "graduationDate": "YYYY-MM or YYYY",
      "gpa": "GPA if mentioned, null otherwise",
      "relevantCoursework": ["Relevant courses if mentioned"]
    }
  ],
  "skills": {
    "technical": ["Programming languages, frameworks, tools"],
    "soft": ["Leadership, communication, etc."],
    "languages": ["English (Native), Spanish (Fluent), etc."],
    "certifications": ["AWS Certified, PMP, etc."]
  },
  "projects": [
    {
      "name": "Project name",
      "description": "What the project does",
      "technologies": ["Tech stack"],
      "link": "URL if provided, null otherwise"
    }
  ],
  "publications": [
    {
      "title": "Publication title",
      "venue": "Journal/Conference name",
      "date": "YYYY-MM or YYYY"
    }
  ]
}

IMPORTANT RULES:
- Return ONLY the JSON object, no markdown code blocks, no explanations
- If a field is not found in the CV, use null or [] (empty array for lists)
- For experience, extract ALL jobs mentioned in reverse chronological order
- For technologies in experience, list all mentioned tools/languages/frameworks
- Calculate duration accurately from start/end dates
- Extract achievements with specific metrics when available
- Be thorough but accurate - don't invent information not in the CV`;
  }

  /**
   * Call Claude API
   */
  private async callClaude(prompt: string): Promise<string> {
    try {
      const response = await this.anthropic.messages.create({
        model: this.model,
        max_tokens: this.maxTokens,
        temperature: 0.3, // Lower temperature for more accurate extraction
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      const textContent = response.content.find((block) => block.type === 'text');
      if (!textContent || textContent.type !== 'text') {
        throw new QuestionGenerationError(
          'Claude response did not contain text',
          'INVALID_RESPONSE',
          { response }
        );
      }

      return textContent.text;
    } catch (error) {
      if (error instanceof QuestionGenerationError) {
        throw error;
      }

      throw new QuestionGenerationError(
        `Claude API call failed: ${(error as Error).message}`,
        'CLAUDE_API_ERROR',
        { error }
      );
    }
  }

  /**
   * Parse structured JSON from Claude response
   */
  private parseStructuredResponse(response: string): StructuredCV {
    try {
      // Try to extract JSON from markdown code blocks if present
      let jsonText = response.trim();

      const jsonMatch = jsonText.match(/```json\s*([\s\S]*?)\s*```/) || jsonText.match(/```\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        jsonText = jsonMatch[1];
      }

      // Try to find JSON object if response has extra text
      const objectMatch = jsonText.match(/\{[\s\S]*\}/);
      if (objectMatch) {
        jsonText = objectMatch[0];
      }

      const parsed = JSON.parse(jsonText);

      // Validate structure
      if (!parsed.experience || !Array.isArray(parsed.experience)) {
        throw new Error('Missing or invalid experience array');
      }
      if (!parsed.education || !Array.isArray(parsed.education)) {
        throw new Error('Missing or invalid education array');
      }
      if (!parsed.skills || typeof parsed.skills !== 'object') {
        throw new Error('Missing or invalid skills object');
      }

      return parsed as StructuredCV;
    } catch (error) {
      throw new QuestionGenerationError(
        `Failed to parse Claude response as JSON: ${(error as Error).message}`,
        'INVALID_RESPONSE',
        { response, error }
      );
    }
  }

  /**
   * Extract metadata from structured CV data
   */
  private extractMetadata(structured: StructuredCV): CVMetadata {
    // Calculate years of experience
    const yearsOfExperience = this.calculateYearsOfExperience(structured.experience);

    // Determine seniority level
    const seniorityLevel = this.determineSeniorityLevel(yearsOfExperience, structured);

    // Determine primary role
    const primaryRole = this.determinePrimaryRole(structured);

    // Extract top skills
    const topSkills = this.extractTopSkills(structured);

    // Extract industry experience
    const industryExperience = this.extractIndustries(structured);

    return {
      seniorityLevel,
      primaryRole,
      yearsOfExperience,
      topSkills,
      industryExperience,
    };
  }

  /**
   * Calculate total years of experience
   */
  private calculateYearsOfExperience(experience: StructuredCV['experience']): number {
    if (!experience || experience.length === 0) return 0;

    // Sum up all durations
    let totalMonths = 0;

    for (const exp of experience) {
      const match = exp.duration.match(/(\d+)\s*year[s]?\s*(\d+)?\s*month[s]?/i);
      if (match) {
        const years = parseInt(match[1], 10) || 0;
        const months = parseInt(match[2], 10) || 0;
        totalMonths += years * 12 + months;
      }
    }

    return Math.round(totalMonths / 12);
  }

  /**
   * Determine seniority level based on experience
   */
  private determineSeniorityLevel(years: number, structured: StructuredCV): CVMetadata['seniorityLevel'] {
    // Check for leadership indicators
    const hasLeadershipRole = structured.experience.some((exp) =>
      /director|vp|vice president|head of|chief|cto|ceo|principal|staff/i.test(exp.title)
    );

    if (hasLeadershipRole || years >= 15) return 'executive';
    if (years >= 10) return 'principal';
    if (years >= 5) return 'senior';
    if (years >= 2) return 'mid';
    return 'entry';
  }

  /**
   * Determine primary role from most recent experience
   */
  private determinePrimaryRole(structured: StructuredCV): string {
    if (structured.experience.length > 0) {
      return structured.experience[0].title;
    }

    // Fallback: try to extract from summary
    if (structured.summary) {
      const roleMatch = structured.summary.match(/(Software Engineer|Data Scientist|Product Manager|Designer|Developer)/i);
      if (roleMatch) return roleMatch[1];
    }

    return 'Professional';
  }

  /**
   * Extract top skills by frequency and recency
   */
  private extractTopSkills(structured: StructuredCV): string[] {
    const skillFrequency = new Map<string, number>();

    // Count skills from technical skills list
    for (const skill of structured.skills.technical) {
      skillFrequency.set(skill.toLowerCase(), (skillFrequency.get(skill.toLowerCase()) || 0) + 2);
    }

    // Count skills mentioned in recent experience (weighted more)
    for (let i = 0; i < Math.min(3, structured.experience.length); i++) {
      const exp = structured.experience[i];
      for (const tech of exp.technologies) {
        const weight = i === 0 ? 3 : 2; // Most recent experience weighted higher
        skillFrequency.set(tech.toLowerCase(), (skillFrequency.get(tech.toLowerCase()) || 0) + weight);
      }
    }

    // Sort by frequency and return top 7
    const sortedSkills = Array.from(skillFrequency.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([skill]) => skill);

    return sortedSkills;
  }

  /**
   * Extract industries from company names and job descriptions
   */
  private extractIndustries(structured: StructuredCV): string[] {
    const industries = new Set<string>();

    // Common industry keywords
    const industryKeywords: Record<string, string> = {
      finance: 'Finance',
      bank: 'Finance',
      healthcare: 'Healthcare',
      hospital: 'Healthcare',
      pharma: 'Healthcare',
      education: 'Education',
      university: 'Education',
      retail: 'Retail',
      ecommerce: 'E-commerce',
      manufacturing: 'Manufacturing',
      energy: 'Energy',
      telecom: 'Telecommunications',
      media: 'Media',
      advertising: 'Advertising',
      insurance: 'Insurance',
      consulting: 'Consulting',
    };

    for (const exp of structured.experience) {
      const text = `${exp.company} ${exp.responsibilities.join(' ')}`.toLowerCase();

      for (const [keyword, industry] of Object.entries(industryKeywords)) {
        if (text.includes(keyword)) {
          industries.add(industry);
        }
      }
    }

    return Array.from(industries);
  }
}
