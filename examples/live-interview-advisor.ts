/**
 * Example: Live Interview Advisor
 *
 * Demonstrates how to use the LiveQuestionAdvisor to get
 * real-time question suggestions during an interview.
 */

import 'dotenv/config';
import { QuestionGenerator, LiveQuestionAdvisor, TranscriptSegment, InterviewPlan } from '../src/index.js';

async function liveAdvisorExample() {
  console.log('🎯 Live Interview Advisor Example\n');

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not set in .env file');
  }

  // Sample CV
  const cvText = `
MICHAEL CHEN
Staff Software Engineer

EXPERIENCE
Staff Engineer | Google | 2020 - Present
- Led architecture for distributed systems serving 100M+ users
- Designed and implemented microservices platform using Kubernetes
- Mentored team of 12 engineers

Senior Engineer | Amazon | 2017 - 2020
- Built real-time analytics pipeline processing 5TB/day
- Reduced API latency by 60% through optimization
- Led migration from monolith to microservices

SKILLS
Go, Python, Kubernetes, PostgreSQL, Redis, Kafka, AWS
  `;

  console.log('📄 Step 1: Parse CV and generate initial questions\n');

  const generator = new QuestionGenerator({ apiKey });
  const result = await generator.generateQuestions({
    type: 'text',
    content: cvText,
  });

  console.log(`✅ Parsed CV for ${result.candidateName}`);
  console.log(`   Generated ${result.questions.length} initial questions\n`);

  // Step 2: Create interview plan
  const interviewPlan: InterviewPlan = {
    overview: {
      totalDuration: 60, // 60 minute interview
      targetQuestions: 12,
      difficulty: 'advanced',
    },
    phases: [
      { name: 'Introduction', duration: 5, focus: 'Background and rapport' },
      { name: 'Technical Deep Dive', duration: 25, focus: 'System design and architecture' },
      { name: 'Behavioral', duration: 15, focus: 'Leadership and teamwork' },
      { name: 'Project Discussion', duration: 10, focus: 'Past projects in detail' },
      { name: 'Closing', duration: 5, focus: 'Questions and wrap-up' },
    ],
    coverageGoals: {
      technical: 0.45,
      behavioral: 0.25,
      projectDeepDive: 0.20,
      cultural: 0.10,
    },
  };

  console.log('📋 Step 2: Initialize Live Advisor\n');

  const advisor = new LiveQuestionAdvisor(apiKey, result.parsedCV, interviewPlan);

  console.log('✅ Live Advisor initialized');
  console.log(`   Duration: ${interviewPlan.overview.totalDuration} minutes`);
  console.log(`   Target: ${interviewPlan.overview.targetQuestions} questions`);
  console.log(`   Difficulty: ${interviewPlan.overview.difficulty}\n`);

  // Step 3: Simulate interview transcript
  console.log('🎤 Step 3: Simulating live interview...\n');
  console.log('=' .repeat(60));

  const transcriptHistory: TranscriptSegment[] = [];

  // Simulate interview exchanges
  const exchanges = [
    {
      speaker: 'interviewer' as const,
      text: 'Tell me about your experience with distributed systems at Google.',
      topics: ['technical', 'distributed systems'],
    },
    {
      speaker: 'candidate' as const,
      text: "At Google, I led the architecture for a distributed caching system that served over 100 million users. We used a combination of Redis and custom-built coordination services. The biggest challenge was maintaining consistency across multiple data centers while ensuring low latency. We implemented a multi-region active-active setup with eventual consistency guarantees.",
      topics: ['technical', 'architecture', 'distributed systems'],
      sentiment: 'positive' as const,
    },
    {
      speaker: 'interviewer' as const,
      text: 'How did you handle the consistency challenges?',
      topics: ['technical', 'distributed systems'],
    },
    {
      speaker: 'candidate' as const,
      text: 'We used a combination of vector clocks and conflict-free replicated data types. For critical operations, we implemented a consensus protocol similar to Raft. The key was understanding which operations needed strong consistency versus eventual consistency.',
      topics: ['technical', 'distributed systems', 'algorithms'],
      sentiment: 'positive' as const,
    },
    {
      speaker: 'interviewer' as const,
      text: 'Tell me about a time you had to lead a difficult technical decision.',
      topics: ['behavioral', 'leadership'],
    },
    {
      speaker: 'candidate' as const,
      text: 'Um... well, there was this one time... we had to decide between two approaches. It was tough. We eventually picked one and it worked out okay.',
      topics: ['behavioral', 'leadership'],
      sentiment: 'neutral' as const,
    },
  ];

  // Process each exchange
  for (let i = 0; i < exchanges.length; i++) {
    const exchange = exchanges[i];

    // Create transcript segment with timestamp
    const segment: TranscriptSegment = {
      timestamp: Date.now() + i * 120000, // Simulate 2 minutes between exchanges
      speaker: exchange.speaker,
      text: exchange.text,
      topics: exchange.topics,
      sentiment: exchange.sentiment,
    };

    transcriptHistory.push(segment);

    // Display the exchange
    const speaker = segment.speaker === 'interviewer' ? 'Interviewer' : 'Candidate';
    console.log(`\n[${Math.floor(i * 2)} min] ${speaker}:`);
    console.log(`"${segment.text}"`);

    // Get live suggestion from advisor
    const suggestion = await advisor.onTranscriptUpdate(segment, transcriptHistory);

    if (suggestion) {
      console.log('\n🔔 LIVE SUGGESTION RECEIVED:');
      console.log('─'.repeat(60));
      console.log(`Trigger: ${suggestion.trigger}`);
      console.log(`Urgency: ${suggestion.urgency}`);
      console.log(`Confidence: ${(suggestion.metadata.confidence * 100).toFixed(0)}%`);
      console.log(`\nReasoning: ${suggestion.reasoning}`);
      console.log(`\n💡 Suggested Question:`);
      console.log(`"${suggestion.suggestedQuestion.question}"`);
      console.log(`\nCategory: ${suggestion.suggestedQuestion.category}`);
      console.log(`Priority: ${suggestion.suggestedQuestion.priority}`);
      console.log(`Expected Duration: ${suggestion.suggestedQuestion.metadata.expectedDuration} min`);

      if (suggestion.suggestedQuestion.followUpQuestions.length > 0) {
        console.log(`\n📝 Follow-up questions:`);
        suggestion.suggestedQuestion.followUpQuestions.forEach((q, idx) => {
          console.log(`${idx + 1}. ${q}`);
        });
      }

      console.log('─'.repeat(60));

      // Simulate interviewer using the suggestion
      if (i < exchanges.length - 1) {
        advisor.markSuggestionAsked(suggestion.id);
        console.log('✅ Suggestion marked as asked\n');
      }
    } else {
      console.log('\n⏸️  No suggestion (cooldown period or no triggers)\n');
    }

    // Small delay to simulate real-time
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  console.log('=' .repeat(60));
  console.log('\n📊 INTERVIEW STATE SUMMARY\n');

  const state = advisor.getState();

  console.log(`Duration: ${state.currentMinute} minutes (of ${state.plan.overview.totalDuration} planned)`);
  console.log(`\nCoverage:`);
  console.log(`  Technical: ${(state.coverage.technical * 100).toFixed(0)}%`);
  console.log(`  Behavioral: ${(state.coverage.behavioral * 100).toFixed(0)}%`);
  console.log(`  Project Deep Dive: ${(state.coverage.projectDeepDive * 100).toFixed(0)}%`);
  console.log(`  Cultural: ${(state.coverage.cultural * 100).toFixed(0)}%`);

  console.log(`\nTopics Covered: ${Array.from(state.topicsCovered).join(', ')}`);

  console.log(`\nCandidate Performance:`);
  console.log(`  Technical Strength: ${state.candidatePerformance.technicalStrength.toFixed(1)}/10`);
  console.log(`  Communication Clarity: ${state.candidatePerformance.communicationClarity.toFixed(1)}/10`);
  console.log(`  Enthusiasm: ${state.candidatePerformance.enthusiasm.toFixed(1)}/10`);

  console.log(`\nFlags:`);
  console.log(`  Running Behind: ${state.flags.runningBehind ? 'YES ⚠️' : 'No'}`);
  console.log(`  Candidate Struggling: ${state.flags.candidateStruggling ? 'YES ⚠️' : 'No'}`);
  console.log(`  Off Script: ${state.flags.interviewerOffScript ? 'YES ⚠️' : 'No'}`);

  console.log('\n' + '=' .repeat(60));
  console.log('SUGGESTION HISTORY');
  console.log('=' .repeat(60));

  const history = advisor.getSuggestionHistory();
  console.log(`\nTotal suggestions made: ${history.length}\n`);

  history.forEach((s, i) => {
    console.log(`${i + 1}. [${s.trigger}] ${s.suggestedQuestion.question.substring(0, 80)}...`);
    console.log(`   Asked: ${s.metadata.asked ? 'Yes ✓' : 'No'}`);
    console.log(`   Dismissed: ${s.metadata.dismissed ? 'Yes' : 'No'}`);
    console.log(`   Confidence: ${(s.metadata.confidence * 100).toFixed(0)}%\n`);
  });

  console.log('=' .repeat(60));
  console.log('✅ Live interview advisor demo complete!');
  console.log('=' .repeat(60));
}

// Run the example
liveAdvisorExample().catch((error) => {
  console.error('❌ Error:', error.message);
  if (error.stack) {
    console.error(error.stack);
  }
  process.exit(1);
});
