/**
 * PDF Parser - Extracts text from PDF files using pdf-parse
 */

import pdf from 'pdf-parse';
import { readFile } from 'fs/promises';
import { QuestionGenerationError } from '../types/index.js';

/**
 * Parse a PDF file from a file path
 * @param filePath - Absolute or relative path to the PDF file
 * @returns Extracted text content
 */
export async function parsePDF(filePath: string): Promise<string> {
  try {
    const dataBuffer = await readFile(filePath);
    const data = await pdf(dataBuffer);

    if (!data.text || data.text.trim().length === 0) {
      throw new QuestionGenerationError(
        'PDF file appears to be empty or contains no extractable text',
        'CV_PARSE_ERROR',
        { filePath }
      );
    }

    return data.text;
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      throw error;
    }

    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new QuestionGenerationError(
        `PDF file not found: ${filePath}`,
        'FILE_NOT_FOUND',
        { filePath, error }
      );
    }

    throw new QuestionGenerationError(
      `Failed to parse PDF file: ${(error as Error).message}`,
      'CV_PARSE_ERROR',
      { filePath, error }
    );
  }
}

/**
 * Parse a PDF from a Buffer (useful for uploads)
 * @param buffer - Buffer containing PDF data
 * @returns Extracted text content
 */
export async function parsePDFBuffer(buffer: Buffer): Promise<string> {
  try {
    const data = await pdf(buffer);

    if (!data.text || data.text.trim().length === 0) {
      throw new QuestionGenerationError(
        'PDF buffer appears to be empty or contains no extractable text',
        'CV_PARSE_ERROR'
      );
    }

    return data.text;
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      throw error;
    }

    throw new QuestionGenerationError(
      `Failed to parse PDF buffer: ${(error as Error).message}`,
      'CV_PARSE_ERROR',
      { error }
    );
  }
}
