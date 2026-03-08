/**
 * Quick Demo - Shows implementation structure without heavy API calls
 */

import 'dotenv/config';
import { RedFlagDetector, LiveQuestionAdvisor, InterviewPlan, ParsedCV, CVMetadata, StructuredCV } from '../src/index.js';

console.log('\n' + '='.repeat(80));
console.log('🚀 INTERVIEW QUESTION GENERATOR - QUICK DEMO');
console.log('='.repeat(80) + '\n');

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.error('❌ ERROR: ANTHROPIC_API_KEY not set');
  process.exit(1);
}

// Sample parsed CV (mock data to avoid API calls)
const mockStructured: StructuredCV = {
  name: 'Jessica Taylor',
  email: 'jessica@email.com',
  experience: [
    {
      company: 'TechStart',
      title: 'Senior Developer',
      startDate: '2023-06',
      endDate: 'Present',
      duration: '6 months',
      responsibilities: ['Lead development', 'Code reviews'],
      achievements: ['Implemented WebSocket features', 'Reduced latency by 30%'],
      technologies: ['React', 'Node.js', 'PostgreSQL'],
    },
    {
      company: 'InnovateCo',
      title: 'Developer',
      startDate: '2022-08',
      endDate: '2023-05',
      duration: '10 months',
      responsibilities: ['Built microservices'],
      achievements: ['Optimized API response time by 45%'],
      technologies: ['Vue', 'Python'],
    },
  ],
  education: [
    {
      institution: 'State University',
      degree: 'BS',
      field: 'Computer Science',
      graduationDate: '2019',
      gpa: '3.6',
    },
  ],
  skills: {
    technical: ['React', 'Node.js', 'Python', 'PostgreSQL'],
    soft: ['Leadership', 'Communication'],
    languages: ['English'],
    certifications: ['AWS Certified Developer'],
  },
};

const mockMetadata: CVMetadata = {
  seniorityLevel: 'senior',
  primaryRole: 'Full-Stack Developer',
  yearsOfExperience: 5,
  topSkills: ['React', 'Node.js', 'Python'],
  industryExperience: ['SaaS', 'E-commerce'],
};

const mockCV: ParsedCV = {
  rawText: 'Mock CV text',
  structured: mockStructured,
  metadata: mockMetadata,
};

console.log('✅ Mock CV Created');
console.log(`   Candidate: ${mockCV.structured.name}`);
console.log(`   Experience: ${mockCV.structured.experience.length} companies`);
console.log(`   Seniority: ${mockCV.metadata.seniorityLevel}\n`);

// ============================================================================
// FEATURE 1: Red Flag Detector
// ============================================================================

console.log('=' .repeat(80));
console.log('🚩 FEATURE 1: RED FLAG DETECTOR');
console.log('─'.repeat(80) + '\n');

console.log('Initializing RedFlagDetector...');
const detector = new RedFlagDetector(apiKey);
console.log('✅ Detector ready\n');

console.log('Detection Methods Available:');
console.log('  ✓ Job hopping analysis (average tenure < 18 months)');
console.log('  ✓ Employment gap detection (> 6 months)');
console.log('  ✓ Skill exaggeration (> 25 skills claimed)');
console.log('  ✓ Missing achievements (lack of metrics)');
console.log('  ✓ Career progression analysis');
console.log('  ✓ Title inflation detection');
console.log('  ✓ AI-powered nuanced analysis with Claude\n');

console.log('Example Red Flag Output:');
console.log(`{
  candidateName: "Jessica Taylor",
  flags: [
    {
      type: "frequent_job_hopping",
      severity: "medium",
      evidence: "4 jobs in 5 years (average 15 months per role)",
      suggestedQuestion: "I notice you've changed roles...",
      confidence: 0.85
    }
  ],
  overallSeverity: "medium",
  recommendedAction: "Probe flagged areas during interview"
}\n`);

// ============================================================================
// FEATURE 2: Live Interview Advisor
// ============================================================================

console.log('=' .repeat(80));
console.log('🎯 FEATURE 2: LIVE INTERVIEW ADVISOR');
console.log('─'.repeat(80) + '\n');

const interviewPlan: InterviewPlan = {
  overview: {
    totalDuration: 60,
    targetQuestions: 12,
    difficulty: 'intermediate',
  },
  coverageGoals: {
    technical: 0.40,
    behavioral: 0.30,
    projectDeepDive: 0.20,
    cultural: 0.10,
  },
};

console.log('Initializing LiveQuestionAdvisor...');
const advisor = new LiveQuestionAdvisor(apiKey, mockCV, interviewPlan);
console.log('✅ Advisor ready\n');

console.log('Real-Time Monitoring Features:');
console.log('  ✓ Coverage gap detection (technical, behavioral, project, cultural)');
console.log('  ✓ Weak area alerts (candidate struggling)');
console.log('  ✓ Interesting answer detection (opportunities for deep dives)');
console.log('  ✓ Time checkpoint warnings (every 15 minutes)');
console.log('  ✓ Deviation alerts (interview going off-script)\n');

console.log('State Tracking:');
const state = advisor.getState();
console.log(`  • Coverage tracking: ${Object.keys(state.coverage).join(', ')}`);
console.log(`  • Performance metrics: ${Object.keys(state.candidatePerformance).join(', ')}`);
console.log(`  • Interview flags: ${Object.keys(state.flags).join(', ')}`);
console.log(`  • Topics covered: ${state.topicsCovered.size} unique topics\n`);

console.log('Example Live Suggestion:');
console.log(`{
  trigger: "coverage_gap",
  urgency: "when_convenient",
  suggestedQuestion: {
    question: "Let's dive into your Python experience...",
    category: "technical",
    priority: "must_ask"
  },
  reasoning: "Technical coverage below target (25%)",
  confidence: 0.85
}\n`);

// ============================================================================
// IMPLEMENTATION DETAILS
// ============================================================================

console.log('=' .repeat(80));
console.log('💡 IMPLEMENTATION DETAILS');
console.log('─'.repeat(80) + '\n');

console.log('File Structure:');
console.log('  src/services/redFlagDetector.ts     - Red flag detection logic');
console.log('  src/services/liveQuestionAdvisor.ts - Real-time interview guidance');
console.log('  src/types/redFlags.ts               - Red flag type definitions');
console.log('  src/types/liveStreaming.ts          - Live advisor types\n');

console.log('Integration Example:');
console.log(`
  import { QuestionGenerator, RedFlagDetector, LiveQuestionAdvisor } from 'interview-question-generator';

  // 1. Parse CV and generate questions
  const generator = new QuestionGenerator({ apiKey });
  const result = await generator.generateQuestions({ type: 'text', content: cvText });

  // 2. Detect red flags
  const detector = new RedFlagDetector(apiKey);
  const redFlags = await detector.detectRedFlags(result.parsedCV);

  // 3. Start live interview with advisor
  const advisor = new LiveQuestionAdvisor(apiKey, result.parsedCV, interviewPlan);
  const suggestion = await advisor.onTranscriptUpdate(newSegment, fullTranscript);
`);

console.log('\n' + '=' .repeat(80));
console.log('✅ QUICK DEMO COMPLETE');
console.log('='.repeat(80) + '\n');

console.log('To Run Full Examples (with actual API calls):');
console.log('  • npx tsx examples/demo.ts                  - Complete demo');
console.log('  • npx tsx examples/red-flag-detection.ts    - Red flag analysis');
console.log('  • npx tsx examples/live-interview-advisor.ts - Live guidance');
console.log('  • npx tsx examples/complete-workflow.ts     - End-to-end flow\n');

console.log('Note: Full examples make multiple Claude API calls and may take 1-2 minutes.\n');
