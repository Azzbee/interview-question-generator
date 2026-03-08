/**
 * Text Parser - Simple validation for plain text CVs
 */

import { QuestionGenerationError } from '../types/index.js';

/**
 * Parse plain text CV (with basic validation)
 * @param content - Plain text CV content
 * @returns Validated text content
 */
export function parseText(content: string): string {
  if (!content || typeof content !== 'string') {
    throw new QuestionGenerationError(
      'Text content must be a non-empty string',
      'CV_PARSE_ERROR',
      { content: typeof content }
    );
  }

  const trimmedContent = content.trim();

  if (trimmedContent.length === 0) {
    throw new QuestionGenerationError(
      'Text content cannot be empty',
      'CV_PARSE_ERROR'
    );
  }

  // Minimum length check - CVs should be at least 100 characters
  if (trimmedContent.length < 100) {
    throw new QuestionGenerationError(
      'Text content appears too short to be a valid CV (minimum 100 characters)',
      'CV_PARSE_ERROR',
      { length: trimmedContent.length }
    );
  }

  return trimmedContent;
}
