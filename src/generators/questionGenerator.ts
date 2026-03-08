/**
 * Question Generator - Main orchestrator that coordinates all components
 * to generate specialized interview questions
 */

import Anthropic from '@anthropic-ai/sdk';
import {
  CVInput,
  ParsedCV,
  InterviewTranscript,
  QuestionGenerationOutput,
  Question,
  CategorizedQuestions,
  InterviewStrategy,
  QuestionGenerationError,
  GeneratorConfig,
} from '../types/index.js';
import { parseCV } from '../parsers/cvParser.js';
import { CVAnalyzer } from '../analyzers/cvAnalyzer.js';
import { PromptBuilder } from './promptBuilder.js';

export class QuestionGenerator {
  private anthropic: Anthropic;
  private cvAnalyzer: CVAnalyzer;
  private promptBuilder: PromptBuilder;
  private model: string;
  private maxTokens: number;
  private temperature: number;

  constructor(config: GeneratorConfig) {
    this.anthropic = new Anthropic({ apiKey: config.apiKey });
    this.model = config.model || 'claude-sonnet-4-20250514';
    this.maxTokens = config.maxTokens || 8192;  // Higher default to avoid truncation
    this.temperature = config.temperature || 0.7;

    this.cvAnalyzer = new CVAnalyzer(config.apiKey, this.model);
    this.promptBuilder = new PromptBuilder();
  }

  /**
   * Generate specialized interview questions from a CV and optional transcript
   * @param cvInput - CV in any supported format
   * @param transcript - Optional previous interview transcript
   * @returns Generated questions with categorization and strategy
   */
  async generateQuestions(
    cvInput: CVInput,
    transcript?: InterviewTranscript
  ): Promise<QuestionGenerationOutput> {
    try {
      // Step 1: Parse CV to raw text
      const rawText = await parseCV(cvInput);

      // Step 2: Analyze CV to extract structured data
      const parsedCV: ParsedCV = await this.cvAnalyzer.analyzeCVText(rawText);

      // Step 3: Build expert prompt
      const prompt = this.promptBuilder.buildPrompt(parsedCV, transcript);

      // Step 4: Call Claude to generate questions
      const response = await this.callClaude(prompt);

      // Step 5: Parse Claude response
      const questions = this.parseClaudeResponse(response);

      // Step 6: Categorize questions
      const categorizedQuestions = this.categorizeQuestions(questions, parsedCV.metadata.seniorityLevel);

      // Step 7: Build interview strategy
      const interviewStrategy = this.buildStrategy(parsedCV, transcript, questions);

      return {
        candidateName: parsedCV.structured.name || 'Candidate',
        generatedAt: new Date().toISOString(),
        interviewStrategy,
        questions,
        categorizedQuestions,
        parsedCV,
      };
    } catch (error) {
      if (error instanceof QuestionGenerationError) {
        throw error;
      }

      throw new QuestionGenerationError(
        `Failed to generate questions: ${(error as Error).message}`,
        'CLAUDE_API_ERROR',
        { error }
      );
    }
  }

  /**
   * Call Claude API to generate questions
   */
  private async callClaude(prompt: string): Promise<string> {
    try {
      const response = await this.anthropic.messages.create({
        model: this.model,
        max_tokens: this.maxTokens,
        temperature: this.temperature,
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
   * Parse Claude response to extract questions
   */
  private parseClaudeResponse(response: string): Question[] {
    try {
      // Try to extract JSON from response
      let jsonText = response.trim();

      // Remove markdown code blocks if present
      const jsonMatch = jsonText.match(/```json\s*([\s\S]*?)\s*```/) || jsonText.match(/```\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        jsonText = jsonMatch[1].trim();
      }

      // Find JSON object (get the outermost {})
      const objectMatch = jsonText.match(/\{[\s\S]*\}/);
      if (objectMatch) {
        jsonText = objectMatch[0];
      }

      // Try to fix common JSON issues
      // Remove trailing commas before closing braces/brackets
      jsonText = jsonText.replace(/,(\s*[}\]])/g, '$1');

      let parsed;
      try {
        parsed = JSON.parse(jsonText);
      } catch (parseError) {
        // If parsing still fails, try to salvage what we can
        console.error('JSON parse error, attempting to fix...');

        // Try removing everything after the last complete question
        const questionsMatch = jsonText.match(/"questions"\s*:\s*\[([\s\S]*)\]/);
        if (questionsMatch) {
          // Find the last complete question object
          const questionsContent = questionsMatch[1];
          const lastCompleteIdx = questionsContent.lastIndexOf('}');
          if (lastCompleteIdx > 0) {
            const fixedContent = questionsContent.substring(0, lastCompleteIdx + 1);
            jsonText = `{"questions": [${fixedContent}]}`;
            jsonText = jsonText.replace(/,(\s*[}\]])/g, '$1'); // Remove trailing commas again
            parsed = JSON.parse(jsonText);
          } else {
            throw parseError;
          }
        } else {
          throw parseError;
        }
      }

      if (!parsed.questions || !Array.isArray(parsed.questions)) {
        throw new Error('Response does not contain questions array');
      }

      if (parsed.questions.length === 0) {
        throw new Error('Questions array is empty');
      }

      // Validate each question has required fields
      for (const question of parsed.questions) {
        if (!question.id || !question.category || !question.question) {
          console.warn('Question missing required fields, skipping:', question);
          continue;
        }
      }

      // Filter out invalid questions
      const validQuestions = parsed.questions.filter((q: any) =>
        q.id && q.category && q.question
      );

      if (validQuestions.length === 0) {
        throw new Error('No valid questions found in response');
      }

      return validQuestions as Question[];
    } catch (error) {
      // Save response to file for debugging
      const debugPath = '/tmp/claude-response-debug.txt';
      try {
        require('fs').writeFileSync(debugPath, response);
        console.error(`Full response saved to: ${debugPath}`);
      } catch {}

      throw new QuestionGenerationError(
        `Failed to parse Claude response: ${(error as Error).message}`,
        'INVALID_RESPONSE',
        { response: response.substring(0, 500) + '...', error }
      );
    }
  }

  /**
   * Categorize questions by type
   */
  private categorizeQuestions(questions: Question[], _seniorityLevel: string): CategorizedQuestions {
    const categorized: CategorizedQuestions = {
      technical: [],
      behavioral: [],
      projectDeep: [],
      problemSolving: [],
      leadership: [],
      systemDesign: [],
    };

    for (const question of questions) {
      switch (question.category) {
        case 'technical':
          categorized.technical.push(question);
          break;
        case 'behavioral':
          categorized.behavioral.push(question);
          break;
        case 'project_deep_dive':
          categorized.projectDeep.push(question);
          break;
        case 'problem_solving':
          categorized.problemSolving.push(question);
          break;
        case 'leadership':
          categorized.leadership.push(question);
          break;
        case 'system_design':
          categorized.systemDesign.push(question);
          break;
      }
    }

    return categorized;
  }

  /**
   * Build interview strategy
   */
  private buildStrategy(
    parsedCV: ParsedCV,
    transcript: InterviewTranscript | undefined,
    questions: Question[]
  ): InterviewStrategy {
    const { metadata } = parsedCV;

    // Calculate recommended duration based on number of questions
    const mustAskCount = questions.filter((q) => q.metadata.priority === 'must_ask').length;
    const shouldAskCount = questions.filter((q) => q.metadata.priority === 'should_ask').length;
    const recommendedDuration = mustAskCount * 8 + shouldAskCount * 5;

    // Determine focus areas from top skills and recent experience
    const focusAreas = [
      ...metadata.topSkills.slice(0, 3),
      ...parsedCV.structured.experience.slice(0, 2).map((exp) => exp.company),
    ];

    // Determine topics to avoid (already covered in transcript)
    const avoidTopics: string[] = transcript?.metadata?.topicsCovered || [];

    // Determine difficulty level
    const difficultyLevel = this.mapSeniorityToDifficulty(metadata.seniorityLevel);

    // Special considerations
    const specialConsiderations: string[] = [];

    if (metadata.yearsOfExperience < 2) {
      specialConsiderations.push('Focus on learning ability and growth potential');
    }

    if (metadata.seniorityLevel === 'senior' || metadata.seniorityLevel === 'principal') {
      specialConsiderations.push('Probe technical leadership and mentoring capabilities');
    }

    if (metadata.industryExperience.length > 0) {
      specialConsiderations.push(`Industry experience: ${metadata.industryExperience.join(', ')}`);
    }

    if (transcript) {
      specialConsiderations.push('Follow up on areas of weakness from previous interview');
    }

    return {
      recommendedDuration,
      focusAreas,
      avoidTopics,
      difficultyLevel,
      specialConsiderations,
    };
  }

  /**
   * Map seniority level to difficulty
   */
  private mapSeniorityToDifficulty(seniority: string): InterviewStrategy['difficultyLevel'] {
    switch (seniority) {
      case 'entry':
        return 'foundational';
      case 'mid':
        return 'intermediate';
      case 'senior':
        return 'advanced';
      case 'principal':
      case 'executive':
        return 'expert';
      default:
        return 'intermediate';
    }
  }
}
