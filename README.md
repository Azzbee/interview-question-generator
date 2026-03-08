# Interview Question Generator

A production-grade TypeScript module that generates highly specialized, targeted interview questions from candidate CVs using Claude AI. Designed for technical recruiters conducting in-depth interviews.

## Features

- **CV-Specific Questions**: Every question references specific details from the candidate's CV
- **Multiple Input Formats**: Supports PDF, DOCX, and plain text CVs
- **Smart Analysis**: Uses Claude AI to extract structured data and generate contextual questions
- **Seniority Adaptation**: Adjusts question difficulty based on candidate experience level
- **Transcript Integration**: Optionally ingests previous interview transcripts to avoid repetition
- **Comprehensive Output**: Includes follow-up questions, evaluation criteria, and interview strategy
- **Production-Ready**: Full TypeScript support with comprehensive error handling

## Installation

```bash
npm install interview-question-generator
```

Or with yarn:

```bash
yarn add interview-question-generator
```

## Prerequisites

- Node.js 18+
- Anthropic API key ([Get one here](https://console.anthropic.com/))

## Quick Start

```typescript
import { QuestionGenerator } from 'interview-question-generator';

// Initialize the generator
const generator = new QuestionGenerator({
  apiKey: process.env.ANTHROPIC_API_KEY!
});

// Generate questions from a text CV
const result = await generator.generateQuestions({
  type: 'text',
  content: `
    John Doe
    Senior Software Engineer

    Experience:
    - Built real-time analytics platform at Google serving 1M+ users
    - Led team of 5 engineers on microservices migration

    Skills: Python, Go, Kubernetes, PostgreSQL
  `
});

// Access generated questions
console.log(`Generated ${result.questions.length} questions`);
console.log(`First question: ${result.questions[0].question}`);
```

## Usage Examples

### Example 1: Basic Usage (Text CV)

```typescript
import { QuestionGenerator } from 'interview-question-generator';

const generator = new QuestionGenerator({
  apiKey: process.env.ANTHROPIC_API_KEY!
});

const result = await generator.generateQuestions({
  type: 'text',
  content: cvText
});

// Print all questions
result.questions.forEach((q, idx) => {
  console.log(`${idx + 1}. [${q.category}] ${q.question}`);
  console.log(`   Priority: ${q.metadata.priority}`);
  console.log(`   Follow-ups: ${q.followUps.length}`);
  console.log('');
});
```

### Example 2: PDF CV

```typescript
const result = await generator.generateQuestions({
  type: 'pdf',
  filePath: './resumes/candidate_cv.pdf'
});

console.log(`Interview Strategy:`);
console.log(`Duration: ${result.interviewStrategy.recommendedDuration} minutes`);
console.log(`Focus Areas: ${result.interviewStrategy.focusAreas.join(', ')}`);
```

### Example 3: DOCX CV

```typescript
const result = await generator.generateQuestions({
  type: 'docx',
  filePath: './resumes/candidate_cv.docx'
});
```

### Example 4: CV Buffer (for file uploads)

```typescript
import { readFile } from 'fs/promises';

const buffer = await readFile('./resume.pdf');

const result = await generator.generateQuestions({
  type: 'buffer',
  buffer,
  mimeType: 'application/pdf'
});
```

### Example 5: With Previous Interview Transcript

```typescript
import { QuestionGenerator, InterviewTranscript } from 'interview-question-generator';

const transcript: InterviewTranscript = {
  sessionId: 'interview_001',
  date: '2024-12-10',
  duration: 45,
  exchanges: [
    {
      timestamp: 0,
      speaker: 'interviewer',
      text: 'Tell me about your experience with distributed systems.'
    },
    {
      timestamp: 15,
      speaker: 'candidate',
      text: 'I built a microservices architecture at my last company...'
    }
  ],
  metadata: {
    topicsCovered: ['distributed systems', 'microservices', 'Python'],
    candidatePerformance: {
      technical: 8,
      communication: 7,
      problemSolving: 9
    }
  }
};

const result = await generator.generateQuestions(
  { type: 'text', content: cvText },
  transcript  // Questions will avoid repeating these topics
);
```

### Example 6: Categorized Questions

```typescript
const result = await generator.generateQuestions({
  type: 'text',
  content: cvText
});

// Access questions by category
console.log('Technical Questions:');
result.categorizedQuestions.technical.forEach(q => {
  console.log(`- ${q.question}`);
});

console.log('\nBehavioral Questions:');
result.categorizedQuestions.behavioral.forEach(q => {
  console.log(`- ${q.question}`);
});

console.log('\nProject Deep Dives:');
result.categorizedQuestions.projectDeep.forEach(q => {
  console.log(`- ${q.question}`);
});
```

### Example 7: Custom Configuration

```typescript
const generator = new QuestionGenerator({
  apiKey: process.env.ANTHROPIC_API_KEY!,
  model: 'claude-sonnet-4-20250514',  // Specify model
  maxTokens: 4096,                     // Max tokens for response
  temperature: 0.7                     // Creativity level (0-1)
});
```

### Example 8: Error Handling

```typescript
import { QuestionGenerator, QuestionGenerationError } from 'interview-question-generator';

const generator = new QuestionGenerator({
  apiKey: process.env.ANTHROPIC_API_KEY!
});

try {
  const result = await generator.generateQuestions({
    type: 'pdf',
    filePath: './resume.pdf'
  });

  console.log(`Success! Generated ${result.questions.length} questions`);
} catch (error) {
  if (error instanceof QuestionGenerationError) {
    switch (error.code) {
      case 'CV_PARSE_ERROR':
        console.error('Failed to parse CV:', error.message);
        break;
      case 'FILE_NOT_FOUND':
        console.error('CV file not found:', error.message);
        break;
      case 'CLAUDE_API_ERROR':
        console.error('Claude API error:', error.message);
        break;
      case 'INVALID_RESPONSE':
        console.error('Invalid response from Claude:', error.message);
        break;
      default:
        console.error('Error:', error.message);
    }
  } else {
    console.error('Unexpected error:', error);
  }
}
```

## API Reference

### `QuestionGenerator`

Main class for generating interview questions.

#### Constructor

```typescript
new QuestionGenerator(config: GeneratorConfig)
```

**Parameters:**
- `config.apiKey` (string, required): Anthropic API key
- `config.model` (string, optional): Claude model to use. Default: `'claude-sonnet-4-20250514'`
- `config.maxTokens` (number, optional): Max tokens for response. Default: `4096`
- `config.temperature` (number, optional): Temperature (0-1). Default: `0.7`

#### Methods

##### `generateQuestions(cvInput, transcript?)`

Generate interview questions from a CV.

```typescript
async generateQuestions(
  cvInput: CVInput,
  transcript?: InterviewTranscript
): Promise<QuestionGenerationOutput>
```

**Parameters:**
- `cvInput`: CV in any supported format (text, PDF, DOCX, or buffer)
- `transcript` (optional): Previous interview transcript

**Returns:** `QuestionGenerationOutput` with questions, categorization, and strategy

### Types

#### `CVInput`

```typescript
type CVInput =
  | { type: 'text'; content: string }
  | { type: 'pdf'; filePath: string }
  | { type: 'docx'; filePath: string }
  | { type: 'buffer'; buffer: Buffer; mimeType: 'application/pdf' | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
```

#### `QuestionGenerationOutput`

```typescript
interface QuestionGenerationOutput {
  candidateName: string;
  generatedAt: string;
  interviewStrategy: InterviewStrategy;
  questions: Question[];
  categorizedQuestions: CategorizedQuestions;
}
```

#### `Question`

```typescript
interface Question {
  id: string;
  category: 'technical' | 'behavioral' | 'project_deep_dive' | 'problem_solving' | 'leadership' | 'system_design' | 'cultural_fit';
  question: string;
  context: {
    derivedFrom: string;
    cvReference?: string;
    transcriptReference?: string;
  };
  rationale: string;
  followUps: string[];
  evaluation: {
    whatToLookFor: string[];
    redFlags: string[];
    excellentAnswer: string;
  };
  metadata: {
    difficulty: 1 | 2 | 3 | 4 | 5;
    estimatedTime: number;
    priority: 'must_ask' | 'should_ask' | 'optional';
    tags: string[];
  };
}
```

#### `InterviewStrategy`

```typescript
interface InterviewStrategy {
  recommendedDuration: number;
  focusAreas: string[];
  avoidTopics: string[];
  difficultyLevel: 'foundational' | 'intermediate' | 'advanced' | 'expert';
  specialConsiderations: string[];
}
```

## Environment Variables

Create a `.env` file in your project root:

```bash
ANTHROPIC_API_KEY=your_api_key_here
```

## Advanced Usage

### Using Individual Components

For advanced use cases, you can use individual components:

```typescript
import {
  CVAnalyzer,
  TranscriptAnalyzer,
  PromptBuilder,
  parseCV
} from 'interview-question-generator';

// Parse CV
const rawText = await parseCV({ type: 'pdf', filePath: './resume.pdf' });

// Analyze CV
const cvAnalyzer = new CVAnalyzer(process.env.ANTHROPIC_API_KEY!);
const parsedCV = await cvAnalyzer.analyzeCVText(rawText);

console.log(`Seniority: ${parsedCV.metadata.seniorityLevel}`);
console.log(`Years of experience: ${parsedCV.metadata.yearsOfExperience}`);

// Analyze transcript
const transcriptAnalyzer = new TranscriptAnalyzer();
const analysis = transcriptAnalyzer.analyzeTranscript(transcript);

console.log(`Topics covered: ${analysis.topicsCovered.join(', ')}`);
console.log(`Areas of strength: ${analysis.areasOfStrength.join(', ')}`);
```

## Best Practices

1. **Provide Detailed CVs**: The more detailed the CV, the better the questions
2. **Use Transcripts**: When available, transcripts significantly improve question quality
3. **Review Generated Questions**: Always review questions before using in actual interviews
4. **Adjust Temperature**: Lower temperature (0.3-0.5) for more consistent questions
5. **Handle Errors Gracefully**: Always wrap API calls in try-catch blocks

## Performance

- CV Parsing: < 5 seconds (for CVs up to 10 pages)
- Question Generation: 20-40 seconds (depending on CV complexity)
- Supports CVs up to 10 pages

## Error Codes

- `CV_PARSE_ERROR`: Failed to parse CV file
- `FILE_NOT_FOUND`: CV file not found
- `CLAUDE_API_ERROR`: Claude API request failed
- `INVALID_RESPONSE`: Claude returned invalid data
- `VALIDATION_ERROR`: Input validation failed
- `UNSUPPORTED_FORMAT`: Unsupported file format

## Requirements

- Node.js >= 18.0.0
- TypeScript >= 5.0.0 (for TypeScript projects)
- Valid Anthropic API key

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Development mode
npm run dev
```

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR.

## Support

For issues or questions:
- GitHub Issues: [github.com/yourrepo/interview-question-generator/issues](https://github.com/yourrepo/interview-question-generator/issues)
- Email: support@example.com

## Changelog

### v1.0.0
- Initial release
- Support for PDF, DOCX, and text CVs
- Claude Sonnet 4 integration
- Transcript analysis
- Comprehensive error handling
