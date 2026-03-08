/**
 * Example: Complete Interview Workflow
 *
 * Demonstrates the full workflow combining:
 * 1. CV parsing
 * 2. Red flag detection
 * 3. Initial question generation
 * 4. Live interview advisor
 *
 * This is the recommended approach for production use.
 */

import 'dotenv/config';
import {
  QuestionGenerator,
  RedFlagDetector,
  LiveQuestionAdvisor,
  InterviewPlan,
  TranscriptSegment,
} from '../src/index.js';

async function completeWorkflow() {
  console.log('🚀 Complete Interview Workflow Example\n');
  console.log('This demonstrates the full end-to-end process:\n');
  console.log('1️⃣  Parse CV');
  console.log('2️⃣  Detect red flags');
  console.log('3️⃣  Generate initial questions');
  console.log('4️⃣  Create interview plan');
  console.log('5️⃣  Monitor live interview with real-time suggestions\n');
  console.log('=' .repeat(70));

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not set in .env file');
  }

  // Sample CV with mixed signals
  const cvText = `
ALEX MORGAN
Senior Software Engineer

CONTACT
alex.morgan@email.com | linkedin.com/in/alexmorgan

EXPERIENCE

Senior Software Engineer | TechCorp | Mar 2023 - Present (9 months)
- Leading development of cloud-native microservices platform
- Architecting distributed systems handling 10M+ requests/day
- Mentoring junior engineers on best practices
- Technologies: Go, Kubernetes, PostgreSQL, Kafka

Software Engineer | DataFlow Inc. | Sep 2022 - Feb 2023 (6 months)
- Built real-time data processing pipelines
- Optimized database queries reducing latency by 40%
- Implemented CI/CD pipelines

Developer | StartupHub | Jan 2022 - Aug 2022 (8 months)
- Developed REST APIs and microservices
- Integrated third-party payment systems
- Worked in agile team environment

Full-Stack Developer | WebSolutions | Apr 2021 - Dec 2021 (9 months)
- Created responsive web applications
- Built backend services with Node.js
- Participated in code reviews

EDUCATION
Bachelor of Science in Computer Science
Tech University, 2020
GPA: 3.7/4.0

SKILLS
Programming: Go, Python, JavaScript, TypeScript, Java, C++, Rust
Frameworks: React, Node.js, Express, FastAPI, Spring Boot
Databases: PostgreSQL, MongoDB, Redis, Cassandra
DevOps: Docker, Kubernetes, AWS, Terraform, Jenkins, GitHub Actions
Other: Microservices, System Design, Agile, TDD, Git

CERTIFICATIONS
- AWS Certified Solutions Architect
- Certified Kubernetes Administrator (CKA)
  `;

  // PHASE 1: CV Parsing and Analysis
  console.log('\n📄 PHASE 1: CV PARSING\n');
  console.log('Parsing and analyzing candidate CV...\n');

  const generator = new QuestionGenerator({ apiKey });
  const parseResult = await generator.generateQuestions({
    type: 'text',
    content: cvText,
  });

  console.log(`✅ CV Parsed Successfully`);
  console.log(`   Candidate: ${parseResult.candidateName}`);
  console.log(`   Years of Experience: ${parseResult.parsedCV.metadata.yearsOfExperience}`);
  console.log(`   Seniority: ${parseResult.parsedCV.metadata.seniority}`);
  console.log(`   Companies: ${parseResult.parsedCV.structured.experience.length}`);
  console.log(`   Education: ${parseResult.parsedCV.structured.education.length} degree(s)`);

  // PHASE 2: Red Flag Detection
  console.log('\n\n🚩 PHASE 2: RED FLAG DETECTION\n');
  console.log('Scanning for potential concerns...\n');

  const redFlagDetector = new RedFlagDetector(apiKey);
  const redFlagAnalysis = await redFlagDetector.detectRedFlags(parseResult.parsedCV);

  console.log(`Overall Severity: ${redFlagAnalysis.overallSeverity.toUpperCase()}`);
  console.log(`Flags Detected: ${redFlagAnalysis.flags.length}`);
  console.log(`\n${redFlagAnalysis.summary}\n`);

  if (redFlagAnalysis.priorityFlags.length > 0) {
    console.log('Top concerns to address in interview:');
    redFlagAnalysis.priorityFlags.forEach((flag, i) => {
      console.log(`\n${i + 1}. ${flag.type.replace(/_/g, ' ')} [${flag.severity}]`);
      console.log(`   Evidence: ${flag.evidence}`);
      console.log(`   Question: "${flag.suggestedQuestion}"`);
    });
  }

  // PHASE 3: Question Generation
  console.log('\n\n💡 PHASE 3: INITIAL QUESTION GENERATION\n');
  console.log(`Generated ${parseResult.questions.length} questions across ${parseResult.categorizedQuestions.length} categories\n`);

  const questionsByPriority = {
    high: parseResult.questions.filter((q) => q.priority === 'high'),
    medium: parseResult.questions.filter((q) => q.priority === 'medium'),
    low: parseResult.questions.filter((q) => q.priority === 'low'),
  };

  console.log(`Priority Distribution:`);
  console.log(`  High: ${questionsByPriority.high.length}`);
  console.log(`  Medium: ${questionsByPriority.medium.length}`);
  console.log(`  Low: ${questionsByPriority.low.length}`);

  console.log(`\nSample high-priority questions:`);
  questionsByPriority.high.slice(0, 3).forEach((q, i) => {
    console.log(`${i + 1}. [${q.category}] ${q.question}`);
  });

  // PHASE 4: Interview Planning
  console.log('\n\n📋 PHASE 4: INTERVIEW PLAN CREATION\n');

  const interviewPlan: InterviewPlan = {
    overview: {
      totalDuration: 60,
      targetQuestions: 15,
      difficulty: parseResult.parsedCV.metadata.seniority === 'senior' ? 'advanced' : 'intermediate',
    },
    phases: [
      { name: 'Warm-up', duration: 5, focus: 'Background and rapport building' },
      { name: 'Technical Assessment', duration: 25, focus: 'System design and architecture' },
      { name: 'Red Flag Probing', duration: 10, focus: 'Address detected concerns' },
      { name: 'Behavioral', duration: 12, focus: 'Teamwork and leadership' },
      { name: 'Q&A', duration: 8, focus: 'Candidate questions and closing' },
    ],
    coverageGoals: {
      technical: 0.45,
      behavioral: 0.25,
      projectDeepDive: 0.20,
      cultural: 0.10,
    },
  };

  console.log(`Created ${interviewPlan.overview.totalDuration}-minute interview plan`);
  console.log(`Target: ${interviewPlan.overview.targetQuestions} questions`);
  console.log(`Difficulty: ${interviewPlan.overview.difficulty}`);
  console.log(`\nPhases:`);
  interviewPlan.phases?.forEach((phase) => {
    console.log(`  - ${phase.name} (${phase.duration} min): ${phase.focus}`);
  });

  // PHASE 5: Live Interview Simulation
  console.log('\n\n🎤 PHASE 5: LIVE INTERVIEW WITH ADVISOR\n');
  console.log('Starting interview with real-time guidance...\n');
  console.log('=' .repeat(70));

  const advisor = new LiveQuestionAdvisor(apiKey, parseResult.parsedCV, interviewPlan);

  // Simulate interview
  const transcript: TranscriptSegment[] = [];
  let minuteCounter = 0;

  const simulatedExchanges = [
    {
      speaker: 'interviewer' as const,
      text: "Thanks for joining us, Alex. Let's start with your current role at TechCorp. You mentioned building cloud-native microservices. Can you walk me through the architecture?",
      topics: ['technical', 'architecture', 'current role'],
    },
    {
      speaker: 'candidate' as const,
      text: "Sure! We built a platform using Kubernetes for orchestration. The system processes over 10 million requests per day across multiple microservices. Each service is independently deployable and communicates via Kafka for event streaming. We use PostgreSQL for transactional data and Redis for caching.",
      topics: ['technical', 'architecture', 'distributed systems', 'microservices'],
      sentiment: 'positive' as const,
    },
    {
      speaker: 'interviewer' as const,
      text: "I see you've changed companies quite frequently - 4 jobs in about 2 years. Can you walk me through those transitions?",
      topics: ['behavioral', 'career', 'job hopping'],
    },
    {
      speaker: 'candidate' as const,
      text: "That's a great question. The first two were actually startups that unfortunately ran into funding issues. WebSolutions shut down entirely, and StartupHub had major layoffs. DataFlow was a contract role that I took while searching for the right permanent position. TechCorp has been exactly what I was looking for - great team, solid funding, and interesting technical challenges.",
      topics: ['behavioral', 'career', 'context'],
      sentiment: 'positive' as const,
    },
  ];

  for (let i = 0; i < simulatedExchanges.length; i++) {
    const exchange = simulatedExchanges[i];
    minuteCounter += 2;

    const segment: TranscriptSegment = {
      timestamp: Date.now() + minuteCounter * 60000,
      speaker: exchange.speaker,
      text: exchange.text,
      topics: exchange.topics,
      sentiment: exchange.sentiment,
    };

    transcript.push(segment);

    console.log(`\n[${minuteCounter} min] ${exchange.speaker.toUpperCase()}:`);
    console.log(`"${segment.text}"`);

    const suggestion = await advisor.onTranscriptUpdate(segment, transcript);

    if (suggestion) {
      console.log('\n┌─ 💡 LIVE SUGGESTION ─────────────────────────────────────────┐');
      console.log(`│ Trigger: ${suggestion.trigger.padEnd(52)} │`);
      console.log(`│ Urgency: ${suggestion.urgency.padEnd(52)} │`);
      console.log('├──────────────────────────────────────────────────────────────┤');
      console.log(`│ ${suggestion.reasoning.substring(0, 60).padEnd(60)} │`);
      console.log('├──────────────────────────────────────────────────────────────┤');
      console.log(`│ Question: ${suggestion.suggestedQuestion.question.substring(0, 49).padEnd(49)} │`);
      console.log(`│           ${suggestion.suggestedQuestion.question.substring(49, 109).padEnd(60)} │`);
      console.log('└──────────────────────────────────────────────────────────────┘');

      advisor.markSuggestionAsked(suggestion.id);
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  console.log('\n' + '=' .repeat(70));

  // PHASE 6: Interview Summary
  console.log('\n📊 PHASE 6: INTERVIEW SUMMARY\n');

  const state = advisor.getState();
  const history = advisor.getSuggestionHistory();

  console.log('Interview Metrics:');
  console.log(`  Duration: ${state.currentMinute}/${state.plan.overview.totalDuration} minutes`);
  console.log(`  Questions Asked: ${state.questionsAsked.length}/${state.plan.overview.targetQuestions} target`);
  console.log(`  Suggestions Made: ${history.length}`);
  console.log(`  Suggestions Used: ${history.filter((s) => s.metadata.asked).length}`);

  console.log('\nCoverage Analysis:');
  const totalCoverage =
    state.coverage.technical + state.coverage.behavioral + state.coverage.projectDeepDive + state.coverage.cultural;
  console.log(`  Technical: ${(state.coverage.technical * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.technical * 100).toFixed(0)}%)`);
  console.log(`  Behavioral: ${(state.coverage.behavioral * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.behavioral * 100).toFixed(0)}%)`);
  console.log(`  Project: ${(state.coverage.projectDeepDive * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.projectDeepDive * 100).toFixed(0)}%)`);
  console.log(`  Cultural: ${(state.coverage.cultural * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.cultural * 100).toFixed(0)}%)`);
  console.log(`  Overall: ${(totalCoverage * 100).toFixed(0)}%`);

  console.log('\nCandidate Assessment:');
  console.log(`  Technical Strength: ${state.candidatePerformance.technicalStrength.toFixed(1)}/10`);
  console.log(`  Communication: ${state.candidatePerformance.communicationClarity.toFixed(1)}/10`);
  console.log(`  Enthusiasm: ${state.candidatePerformance.enthusiasm.toFixed(1)}/10`);

  console.log('\nInterview Health:');
  console.log(`  On Schedule: ${state.flags.runningBehind ? '❌ Behind' : '✅ On track'}`);
  console.log(`  Candidate Performance: ${state.flags.candidateStruggling ? '⚠️  Struggling' : '✅ Good'}`);
  console.log(`  Following Plan: ${state.flags.interviewerOffScript ? '⚠️  Off script' : '✅ On script'}`);

  console.log('\nRed Flags to Document:');
  redFlagAnalysis.priorityFlags.forEach((flag, i) => {
    const addressed = transcript.some((t) => t.topics.some((topic) => flag.type.includes(topic)));
    console.log(`  ${i + 1}. ${flag.type.replace(/_/g, ' ')} - ${addressed ? '✅ Addressed' : '⚠️  Not yet addressed'}`);
  });

  console.log('\n' + '=' .repeat(70));
  console.log('\n✅ COMPLETE WORKFLOW FINISHED');
  console.log('\nKey Takeaways:');
  console.log('• CV parsing and analysis provided comprehensive candidate profile');
  console.log('• Red flag detection identified areas needing attention');
  console.log('• Initial questions were tailored to candidate background');
  console.log('• Live advisor provided real-time guidance during interview');
  console.log('• All systems worked together for optimal interview experience');
  console.log('\n' + '=' .repeat(70));
}

// Run the complete workflow
completeWorkflow().catch((error) => {
  console.error('❌ Error:', error.message);
  if (error.stack) {
    console.error(error.stack);
  }
  process.exit(1);
});
