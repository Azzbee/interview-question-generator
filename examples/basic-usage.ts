/**
 * Example: Basic usage of Interview Question Generator
 *
 * Run with: tsx examples/basic-usage.ts
 */

import 'dotenv/config';
import { readFile } from 'fs/promises';
import { QuestionGenerator, QuestionGenerationError, InterviewTranscript } from '../src/index.js';

async function main() {
  // Check for API key
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('ERROR: ANTHROPIC_API_KEY environment variable not set');
    console.error('Please set it in your .env file or export it:');
    console.error('  export ANTHROPIC_API_KEY=your_api_key_here');
    process.exit(1);
  }

  console.log('🚀 Interview Question Generator - Basic Usage Example\n');

  // Initialize the generator
  const generator = new QuestionGenerator({
    apiKey,
    temperature: 0.7,
  });

  try {
    // Example 1: Generate questions from text CV
    console.log('📄 Example 1: Generating questions from text CV...\n');

    const cvText = await readFile('./tests/fixtures/sample-cv.txt', 'utf-8');

    const result = await generator.generateQuestions({
      type: 'text',
      content: cvText,
    });

    console.log(`✅ Success! Generated ${result.questions.length} questions\n`);

    // Print interview strategy
    console.log('📋 INTERVIEW STRATEGY:');
    console.log(`   Candidate: ${result.candidateName}`);
    console.log(`   Recommended Duration: ${result.interviewStrategy.recommendedDuration} minutes`);
    console.log(`   Difficulty Level: ${result.interviewStrategy.difficultyLevel}`);
    console.log(`   Focus Areas: ${result.interviewStrategy.focusAreas.slice(0, 3).join(', ')}\n`);

    // Print categorized question counts
    console.log('📊 QUESTION BREAKDOWN:');
    console.log(`   Technical: ${result.categorizedQuestions.technical.length}`);
    console.log(`   Behavioral: ${result.categorizedQuestions.behavioral.length}`);
    console.log(`   Project Deep Dives: ${result.categorizedQuestions.projectDeep.length}`);
    console.log(`   Problem Solving: ${result.categorizedQuestions.problemSolving.length}`);
    console.log(`   System Design: ${result.categorizedQuestions.systemDesign.length}`);
    console.log(`   Leadership: ${result.categorizedQuestions.leadership.length}\n`);

    // Print first 3 questions
    console.log('💡 SAMPLE QUESTIONS:\n');
    result.questions.slice(0, 3).forEach((q, idx) => {
      console.log(`${idx + 1}. [${q.category.toUpperCase()}] ${q.question}`);
      console.log(`   Priority: ${q.metadata.priority} | Difficulty: ${q.metadata.difficulty}/5 | Time: ${q.metadata.estimatedTime}min`);
      console.log(`   Rationale: ${q.rationale}`);
      console.log(`   Follow-ups:`);
      q.followUps.slice(0, 2).forEach((followUp) => {
        console.log(`     - ${followUp}`);
      });
      console.log('');
    });

    // Example 2: Generate questions with transcript
    console.log('\n📄 Example 2: Generating questions with previous interview transcript...\n');

    const transcriptData = await readFile('./tests/fixtures/sample-transcript.json', 'utf-8');
    const transcript: InterviewTranscript = JSON.parse(transcriptData);

    const resultWithTranscript = await generator.generateQuestions(
      {
        type: 'text',
        content: cvText,
      },
      transcript
    );

    console.log(`✅ Success! Generated ${resultWithTranscript.questions.length} questions (with transcript context)\n`);

    console.log('🚫 TOPICS TO AVOID (already covered):');
    resultWithTranscript.interviewStrategy.avoidTopics.forEach((topic) => {
      console.log(`   - ${topic}`);
    });

    console.log('\n🎯 NEW FOCUS AREAS:');
    resultWithTranscript.interviewStrategy.specialConsiderations.forEach((consideration) => {
      console.log(`   - ${consideration}`);
    });

    console.log('\n💡 SAMPLE QUESTIONS (with transcript context):\n');
    resultWithTranscript.questions.slice(0, 2).forEach((q, idx) => {
      console.log(`${idx + 1}. [${q.category.toUpperCase()}] ${q.question}`);
      console.log(`   Context: ${q.context.derivedFrom}`);
      if (q.context.transcriptReference) {
        console.log(`   Transcript Reference: ${q.context.transcriptReference}`);
      }
      console.log('');
    });

    // Print evaluation criteria for first question
    const firstQuestion = result.questions[0];
    console.log('\n📝 EVALUATION CRITERIA (for first question):\n');
    console.log(`Question: ${firstQuestion.question}\n`);
    console.log('What to look for:');
    firstQuestion.evaluation.whatToLookFor.forEach((item) => {
      console.log(`   ✅ ${item}`);
    });
    console.log('\nRed flags:');
    firstQuestion.evaluation.redFlags.forEach((item) => {
      console.log(`   ❌ ${item}`);
    });
    console.log(`\nExcellent answer: ${firstQuestion.evaluation.excellentAnswer}\n`);

    console.log('\n✨ Done! Check the generated questions above.');
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      console.error(`\n❌ Error [${error.code}]: ${error.message}`);
      if (error.details) {
        console.error('Details:', error.details);
      }
    } else {
      console.error('\n❌ Unexpected error:', error);
    }
    process.exit(1);
  }
}

// Run the example
main().catch(console.error);
