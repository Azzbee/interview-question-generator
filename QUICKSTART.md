# Quick Start Guide

## Setup (Done! ✅)

Your API key is configured and the system is ready to use.

## Running the Example

```bash
cd interview-question-generator
npx tsx examples/quick-test.ts
```

This will:
1. Load your API key from `.env`
2. Generate questions from a simple test CV
3. Display the results

## Using in Your Own Code

### Basic Usage

```typescript
import 'dotenv/config';  // Load .env file
import { QuestionGenerator } from './src/index.js';

const generator = new QuestionGenerator({
  apiKey: process.env.ANTHROPIC_API_KEY!
});

// Generate from text CV
const result = await generator.generateQuestions({
  type: 'text',
  content: `Your CV text here...`
});

console.log(`Generated ${result.questions.length} questions`);
result.questions.forEach((q, i) => {
  console.log(`${i + 1}. ${q.question}`);
});
```

### With PDF/DOCX

```typescript
// From PDF file
const result = await generator.generateQuestions({
  type: 'pdf',
  filePath: './path/to/resume.pdf'
});

// From DOCX file
const result = await generator.generateQuestions({
  type: 'docx',
  filePath: './path/to/resume.docx'
});
```

### With Previous Interview Transcript

```typescript
const transcript = {
  sessionId: 'interview_001',
  date: '2024-12-10',
  duration: 45,
  exchanges: [
    { timestamp: 0, speaker: 'interviewer', text: 'Question...' },
    { timestamp: 15, speaker: 'candidate', text: 'Answer...' }
  ],
  metadata: {
    topicsCovered: ['Python', 'Machine Learning']
  }
};

const result = await generator.generateQuestions(
  { type: 'text', content: cvText },
  transcript  // Questions will avoid these topics
);
```

## What You Get

Each question includes:
- **Question text**: CV-specific, never generic
- **Category**: technical, behavioral, project_deep_dive, etc.
- **Rationale**: Why this question matters for this candidate
- **Follow-ups**: 2-3 follow-up questions
- **Evaluation criteria**: What to look for, red flags, excellent answers
- **Metadata**: Difficulty (1-5), estimated time, priority, tags

## Common Issues

### "API Key not found"
Make sure `.env` file exists with:
```
ANTHROPIC_API_KEY=your_key_here
```
(No quotes around the key!)

### "Response truncated" errors
Increase max tokens:
```typescript
const generator = new QuestionGenerator({
  apiKey: process.env.ANTHROPIC_API_KEY!,
  maxTokens: 8192  // Default is now 8192
});
```

## Full Example

See `examples/basic-usage.ts` for a comprehensive example with:
- Error handling
- Both simple and transcript-based generation
- Formatted output

Run it with:
```bash
npx tsx examples/basic-usage.ts
```

## Need Help?

Check the full README.md for complete documentation!
