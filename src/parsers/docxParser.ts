/**
 * DOCX Parser - Extracts text from DOCX files using mammoth
 */

import mammoth from 'mammoth';
import { readFile } from 'fs/promises';
import { QuestionGenerationError } from '../types/index.js';

/**
 * Parse a DOCX file from a file path
 * @param filePath - Absolute or relative path to the DOCX file
 * @returns Extracted text content
 */
export async function parseDOCX(filePath: string): Promise<string> {
  try {
    const buffer = await readFile(filePath);
    const result = await mammoth.extractRawText({ buffer });

    if (!result.value || result.value.trim().length === 0) {
      throw new QuestionGenerationError(
        'DOCX file appears to be empty or contains no extractable text',
        'CV_PARSE_ERROR',
        { filePath }
      );
    }

    // Log warnings if any (e.g., unsupported formatting)
    if (result.messages && result.messages.length > 0) {
      console.warn('DOCX parsing warnings:', result.messages);
    }

    return result.value;
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      throw error;
    }

    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new QuestionGenerationError(
        `DOCX file not found: ${filePath}`,
        'FILE_NOT_FOUND',
        { filePath, error }
      );
    }

    throw new QuestionGenerationError(
      `Failed to parse DOCX file: ${(error as Error).message}`,
      'CV_PARSE_ERROR',
      { filePath, error }
    );
  }
}

/**
 * Parse a DOCX from a Buffer (useful for uploads)
 * @param buffer - Buffer containing DOCX data
 * @returns Extracted text content
 */
export async function parseDOCXBuffer(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });

    if (!result.value || result.value.trim().length === 0) {
      throw new QuestionGenerationError(
        'DOCX buffer appears to be empty or contains no extractable text',
        'CV_PARSE_ERROR'
      );
    }

    // Log warnings if any
    if (result.messages && result.messages.length > 0) {
      console.warn('DOCX parsing warnings:', result.messages);
    }

    return result.value;
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      throw error;
    }

    throw new QuestionGenerationError(
      `Failed to parse DOCX buffer: ${(error as Error).message}`,
      'CV_PARSE_ERROR',
      { error }
    );
  }
}
