/**
 * CV Parser - Main orchestrator that routes to appropriate parser based on input type
 */

import { CVInput, QuestionGenerationError } from '../types/index.js';
import { parsePDF, parsePDFBuffer } from './pdfParser.js';
import { parseDOCX, parseDOCXBuffer } from './docxParser.js';
import { parseText } from './textParser.js';

/**
 * Parse CV from any supported format
 * @param input - CV input (text, PDF, DOCX, or buffer)
 * @returns Extracted raw text from CV
 */
export async function parseCV(input: CVInput): Promise<string> {
  try {
    switch (input.type) {
      case 'text':
        return parseText(input.content);

      case 'pdf':
        return await parsePDF(input.filePath);

      case 'docx':
        return await parseDOCX(input.filePath);

      case 'buffer':
        if (input.mimeType === 'application/pdf') {
          return await parsePDFBuffer(input.buffer);
        } else if (
          input.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ) {
          return await parseDOCXBuffer(input.buffer);
        } else {
          throw new QuestionGenerationError(
            `Unsupported buffer MIME type: ${input.mimeType}`,
            'UNSUPPORTED_FORMAT',
            { mimeType: input.mimeType }
          );
        }

      default:
        // TypeScript should prevent this, but just in case
        throw new QuestionGenerationError(
          `Unsupported CV input type: ${(input as any).type}`,
          'UNSUPPORTED_FORMAT',
          { input }
        );
    }
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      throw error;
    }

    throw new QuestionGenerationError(
      `Failed to parse CV: ${(error as Error).message}`,
      'CV_PARSE_ERROR',
      { error }
    );
  }
}
