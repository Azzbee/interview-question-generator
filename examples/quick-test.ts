/**
 * Quick test to verify the system works
 */

import 'dotenv/config';
import { QuestionGenerator } from '../src/index.js';

async function quickTest() {
  console.log('🧪 Quick Test - Interview Question Generator\n');

  // Check API key
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('❌ ERROR: ANTHROPIC_API_KEY not found in environment');
    console.error('Make sure your .env file exists and contains:');
    console.error('ANTHROPIC_API_KEY=your_key_here');
    process.exit(1);
  }

  console.log('✅ API Key loaded successfully');
  console.log(`   Key: ${apiKey.substring(0, 20)}...\n`);

  // Initialize generator
  console.log('📦 Initializing QuestionGenerator...');
  const generator = new QuestionGenerator({
    apiKey,
    maxTokens: 8192,  // Increase max tokens to avoid truncation
    temperature: 0.7
  });
  console.log('✅ Generator initialized\n');

  // Simple CV test
  console.log('📝 Testing with a simple CV...');
  const testCV = `
John Smith
Senior Software Engineer

Experience:
- Led development of microservices platform at Google (2020-2023)
- Managed team of 8 engineers
- Built real-time analytics system serving 1M+ users

Skills: Python, Go, Kubernetes, PostgreSQL, React
  `;

  try {
    console.log('🤖 Calling Claude API to generate questions...\n');

    const result = await generator.generateQuestions({
      type: 'text',
      content: testCV,
    });

    console.log('✅ SUCCESS! Questions generated\n');
    console.log('📊 Results:');
    console.log(`   - Candidate: ${result.candidateName}`);
    console.log(`   - Total Questions: ${result.questions.length}`);
    console.log(`   - Recommended Duration: ${result.interviewStrategy.recommendedDuration} minutes`);
    console.log(`   - Difficulty: ${result.interviewStrategy.difficultyLevel}\n`);

    console.log('💡 First Question:');
    console.log(`   ${result.questions[0].question}\n`);

    console.log('✨ Everything is working correctly!');
  } catch (error: any) {
    console.error('❌ Test failed:', error.message);
    if (error.code) {
      console.error('   Error code:', error.code);
    }
    process.exit(1);
  }
}

quickTest().catch(console.error);
