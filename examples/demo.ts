/**
 * Demo Script - Interview Question Generator with Red Flag Detection & Live Advisor
 *
 * This comprehensive demo showcases all three major features:
 * 1. CV Parsing and Question Generation
 * 2. Red Flag Detection with Interview Question Suggestions
 * 3. Live Interview Advisor with Real-Time Guidance
 *
 * Run with: npx tsx examples/demo.ts
 */

import 'dotenv/config';
import {
  QuestionGenerator,
  RedFlagDetector,
  LiveQuestionAdvisor,
  InterviewPlan,
  TranscriptSegment,
} from '../src/index.js';

// Sample CV for demo
const SAMPLE_CV = `
JESSICA TAYLOR
Senior Full-Stack Developer

CONTACT
jessica.taylor@email.com | (555) 987-6543
github.com/jtaylor | linkedin.com/in/jessicataylor

SUMMARY
Results-driven Senior Full-Stack Developer with 5+ years of experience building
scalable web applications. Passionate about clean code and modern development practices.

EXPERIENCE

Senior Full-Stack Developer | TechStart Solutions | June 2023 - Present (6 months)
- Building next-generation SaaS platform using React and Node.js
- Implementing real-time features with WebSockets
- Leading sprint planning and code reviews
- Technologies: React, TypeScript, Node.js, PostgreSQL, AWS

Full-Stack Developer | InnovateCo | August 2022 - May 2023 (10 months)
- Developed microservices architecture for e-commerce platform
- Reduced API response time by 45% through optimization
- Mentored 2 junior developers
- Technologies: Vue.js, Python, Docker, Redis

Software Developer | StartupHub | March 2021 - July 2022 (17 months)
- Built RESTful APIs and integrated third-party services
- Implemented CI/CD pipelines with GitHub Actions
- Participated in agile development process
- Technologies: React, Express.js, MongoDB

Junior Developer | WebCorp | January 2020 - February 2021 (14 months)
- Created responsive web interfaces
- Fixed bugs and implemented feature requests
- Worked with design team on UI/UX improvements
- Technologies: JavaScript, HTML/CSS, jQuery

EDUCATION
Bachelor of Science in Computer Science
State Technical University, 2019
GPA: 3.6/4.0
Dean's List: 2017, 2018, 2019

SKILLS
Languages: JavaScript, TypeScript, Python, SQL
Frontend: React, Vue.js, Next.js, TailwindCSS
Backend: Node.js, Express, FastAPI, Django
Databases: PostgreSQL, MongoDB, Redis
DevOps: Docker, AWS, CI/CD, Git
Other: REST APIs, WebSockets, Agile, TDD

CERTIFICATIONS
- AWS Certified Developer - Associate (2023)
- MongoDB Certified Developer (2022)
`;

async function runDemo() {
  console.log('\n' + '='.repeat(80));
  console.log('🚀 INTERVIEW QUESTION GENERATOR - COMPLETE DEMO');
  console.log('='.repeat(80) + '\n');

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('❌ ERROR: ANTHROPIC_API_KEY not set in .env file');
    console.log('\n💡 To run this demo:');
    console.log('   1. Create a .env file in the project root');
    console.log('   2. Add: ANTHROPIC_API_KEY=your-key-here');
    console.log('   3. Run: npx tsx examples/demo.ts\n');
    process.exit(1);
  }

  // ============================================================================
  // PART 1: CV PARSING AND QUESTION GENERATION
  // ============================================================================

  console.log('📄 PART 1: CV PARSING & QUESTION GENERATION');
  console.log('─'.repeat(80) + '\n');

  console.log('Parsing CV and generating tailored interview questions...\n');

  const generator = new QuestionGenerator({ apiKey });
  const result = await generator.generateQuestions({
    type: 'text',
    content: SAMPLE_CV,
  });

  console.log(`✅ CV Parsed Successfully!\n`);
  console.log(`Candidate: ${result.candidateName}`);
  console.log(`Seniority: ${result.parsedCV.metadata.seniority}`);
  console.log(`Years of Experience: ${result.parsedCV.metadata.yearsOfExperience}`);
  console.log(`Primary Role: ${result.parsedCV.metadata.primaryRole}`);
  console.log(`Companies: ${result.parsedCV.structured.experience.length}`);
  console.log(`\nTop Skills: ${result.parsedCV.metadata.topSkills.join(', ')}`);

  console.log(`\n📊 Generated ${result.questions.length} Questions:`);
  console.log(`   - High Priority: ${result.questions.filter((q) => q.metadata.priority === 'must_ask').length}`);
  console.log(`   - Medium Priority: ${result.questions.filter((q) => q.metadata.priority === 'should_ask').length}`);
  console.log(`   - Optional: ${result.questions.filter((q) => q.metadata.priority === 'optional').length}`);

  console.log('\n💡 Sample Questions:\n');
  result.questions.slice(0, 3).forEach((q, i) => {
    console.log(`${i + 1}. [${q.category}] ${q.question}`);
    console.log(`   Priority: ${q.metadata.priority} | Difficulty: ${q.metadata.difficulty}/5 | Time: ${q.metadata.estimatedTime}min`);
    console.log(`   Rationale: ${q.rationale}\n`);
  });

  // ============================================================================
  // PART 2: RED FLAG DETECTION
  // ============================================================================

  console.log('\n' + '='.repeat(80));
  console.log('🚩 PART 2: RED FLAG DETECTION');
  console.log('─'.repeat(80) + '\n');

  console.log('Analyzing CV for potential concerns and red flags...\n');

  const redFlagDetector = new RedFlagDetector(apiKey);
  const redFlags = await redFlagDetector.detectRedFlags(result.parsedCV);

  console.log(`Overall Assessment: ${redFlags.overallSeverity.toUpperCase()}`);
  console.log(`Flags Detected: ${redFlags.flags.length}\n`);
  console.log(redFlags.summary);
  console.log(`\n${redFlags.recommendedAction}\n`);

  if (redFlags.priorityFlags.length > 0) {
    console.log('⚠️  Priority Concerns to Address:\n');

    redFlags.priorityFlags.forEach((flag, i) => {
      console.log(`${i + 1}. ${flag.type.replace(/_/g, ' ').toUpperCase()} [${flag.severity}]`);
      console.log(`   Confidence: ${(flag.confidence * 100).toFixed(0)}%`);
      console.log(`   Evidence: ${flag.evidence}`);
      console.log(`   Analysis: ${flag.analysis}`);
      console.log(`\n   💬 Suggested Question:`);
      console.log(`   "${flag.suggestedQuestion}"\n`);

      if (flag.mitigatingFactors && flag.mitigatingFactors.length > 0) {
        console.log(`   ⚖️  Mitigating Factors:`);
        flag.mitigatingFactors.forEach((f) => console.log(`   - ${f}`));
        console.log('');
      }
    });
  } else {
    console.log('✅ No significant red flags detected. Candidate profile looks solid!\n');
  }

  // ============================================================================
  // PART 3: LIVE INTERVIEW ADVISOR
  // ============================================================================

  console.log('\n' + '='.repeat(80));
  console.log('🎯 PART 3: LIVE INTERVIEW ADVISOR');
  console.log('─'.repeat(80) + '\n');

  console.log('Setting up real-time interview guidance system...\n');

  // Create interview plan
  const interviewPlan: InterviewPlan = {
    overview: {
      totalDuration: 60,
      targetQuestions: 12,
      difficulty: 'intermediate',
    },
    phases: [
      { name: 'Introduction', duration: 5, focus: 'Background and experience' },
      { name: 'Technical Assessment', duration: 25, focus: 'Coding and system design' },
      { name: 'Behavioral Questions', duration: 15, focus: 'Teamwork and leadership' },
      { name: 'Project Discussion', duration: 10, focus: 'Past work deep dive' },
      { name: 'Q&A', duration: 5, focus: 'Candidate questions' },
    ],
    coverageGoals: {
      technical: 0.40,
      behavioral: 0.30,
      projectDeepDive: 0.20,
      cultural: 0.10,
    },
  };

  const advisor = new LiveQuestionAdvisor(apiKey, result.parsedCV, interviewPlan);

  console.log(`✅ Live Advisor Initialized`);
  console.log(`   Duration: ${interviewPlan.overview.totalDuration} minutes`);
  console.log(`   Target Questions: ${interviewPlan.overview.targetQuestions}`);
  console.log(`   Difficulty Level: ${interviewPlan.overview.difficulty}\n`);

  console.log('🎤 Simulating Live Interview...\n');
  console.log('─'.repeat(80));

  // Simulate interview exchanges
  const exchanges = [
    {
      speaker: 'interviewer' as const,
      text: "Hi Jessica, thanks for joining us today. Let's start with your current role at TechStart Solutions. What have you been working on?",
      topics: ['introduction', 'current_role'],
    },
    {
      speaker: 'candidate' as const,
      text: "Thanks for having me! At TechStart, I'm leading the development of a new SaaS platform. We're building it with React and Node.js, and one of the most interesting parts has been implementing real-time collaboration features using WebSockets. We've had to solve some challenging problems around concurrent editing and state synchronization.",
      topics: ['technical', 'current_role', 'architecture'],
      sentiment: 'positive' as const,
    },
    {
      speaker: 'interviewer' as const,
      text: 'That sounds interesting. Tell me more about the WebSocket implementation and how you handled the state synchronization.',
      topics: ['technical', 'deep_dive'],
    },
    {
      speaker: 'candidate' as const,
      text: "We're using Socket.io for the WebSocket layer, and we implemented operational transformation for the concurrent editing. The tricky part was handling conflicts when multiple users edit the same section simultaneously. We ended up using a version vector clock approach to ensure eventual consistency.",
      topics: ['technical', 'architecture', 'problem_solving'],
      sentiment: 'positive' as const,
    },
  ];

  const transcript: TranscriptSegment[] = [];
  let minute = 0;

  for (let i = 0; i < exchanges.length; i++) {
    const exchange = exchanges[i];
    minute += 2;

    const segment: TranscriptSegment = {
      timestamp: Date.now() + minute * 60000,
      speaker: exchange.speaker,
      text: exchange.text,
      topics: exchange.topics,
      sentiment: exchange.sentiment,
    };

    transcript.push(segment);

    // Display exchange
    console.log(`\n[${minute} min] ${segment.speaker.toUpperCase()}:`);
    console.log(`"${segment.text}"`);

    // Get live suggestion
    const suggestion = await advisor.onTranscriptUpdate(segment, transcript);

    if (suggestion) {
      console.log('\n🔔 LIVE SUGGESTION:');
      console.log('┌─' + '─'.repeat(76) + '─┐');
      console.log(`│ Trigger: ${suggestion.trigger.padEnd(67)} │`);
      console.log(`│ Urgency: ${suggestion.urgency.padEnd(67)} │`);
      console.log(`│ Confidence: ${((suggestion.metadata.confidence * 100).toFixed(0) + '%').padEnd(64)} │`);
      console.log('├─' + '─'.repeat(76) + '─┤');
      console.log(`│ Reasoning: ${suggestion.reasoning.substring(0, 65).padEnd(65)} │`);
      if (suggestion.reasoning.length > 65) {
        console.log(`│            ${suggestion.reasoning.substring(65, 130).padEnd(65)} │`);
      }
      console.log('├─' + '─'.repeat(76) + '─┤');
      const question = suggestion.suggestedQuestion.question;
      console.log(`│ 💡 ${question.substring(0, 72).padEnd(72)} │`);
      if (question.length > 72) {
        console.log(`│    ${question.substring(72, 145).padEnd(73)} │`);
      }
      console.log('└─' + '─'.repeat(76) + '─┘');

      advisor.markSuggestionAsked(suggestion.id);
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // ============================================================================
  // SUMMARY
  // ============================================================================

  console.log('\n' + '='.repeat(80));
  console.log('📊 INTERVIEW SESSION SUMMARY');
  console.log('='.repeat(80) + '\n');

  const state = advisor.getState();
  const history = advisor.getSuggestionHistory();

  console.log(`Interview Progress: ${state.currentMinute}/${state.plan.overview.totalDuration} minutes (${((state.currentMinute / state.plan.overview.totalDuration) * 100).toFixed(0)}%)`);

  console.log('\n📈 Coverage Analysis:');
  console.log(`  Technical:        ${(state.coverage.technical * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.technical * 100).toFixed(0)}%)`);
  console.log(`  Behavioral:       ${(state.coverage.behavioral * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.behavioral * 100).toFixed(0)}%)`);
  console.log(`  Project Deep Dive: ${(state.coverage.projectDeepDive * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.projectDeepDive * 100).toFixed(0)}%)`);
  console.log(`  Cultural:         ${(state.coverage.cultural * 100).toFixed(0)}% (goal: ${(interviewPlan.coverageGoals.cultural * 100).toFixed(0)}%)`);

  console.log('\n👤 Candidate Performance:');
  console.log(`  Technical Strength:     ${state.candidatePerformance.technicalStrength.toFixed(1)}/10`);
  console.log(`  Communication Clarity:  ${state.candidatePerformance.communicationClarity.toFixed(1)}/10`);
  console.log(`  Enthusiasm:             ${state.candidatePerformance.enthusiasm.toFixed(1)}/10`);

  console.log('\n🎯 Live Suggestions:');
  console.log(`  Total Generated: ${history.length}`);
  console.log(`  Actually Used:   ${history.filter((s) => s.metadata.asked).length}`);
  console.log(`  Dismissed:       ${history.filter((s) => s.metadata.dismissed).length}`);

  if (redFlags.flags.length > 0) {
    const addressedFlags = redFlags.flags.filter((flag) =>
      transcript.some((t) =>
        t.text.toLowerCase().includes(flag.type.replace(/_/g, ' '))
      )
    );

    console.log('\n⚠️  Red Flag Status:');
    console.log(`  Total Detected:  ${redFlags.flags.length}`);
    console.log(`  Addressed:       ${addressedFlags.length}`);
    console.log(`  Still Pending:   ${redFlags.flags.length - addressedFlags.length}`);
  }

  console.log('\n' + '='.repeat(80));
  console.log('✅ DEMO COMPLETE');
  console.log('='.repeat(80) + '\n');

  console.log('Key Features Demonstrated:\n');
  console.log('✓ CV parsing and structured data extraction');
  console.log('✓ Intelligent question generation tailored to candidate');
  console.log('✓ Automated red flag detection with suggested follow-ups');
  console.log('✓ Real-time interview guidance and suggestions');
  console.log('✓ Coverage tracking and performance assessment');
  console.log('✓ Complete interview workflow from CV to live session\n');

  console.log('📚 Next Steps:\n');
  console.log('• Check out examples/basic-usage.ts for simple integration');
  console.log('• See examples/red-flag-detection.ts for red flag analysis');
  console.log('• Explore examples/live-interview-advisor.ts for real-time features');
  console.log('• Read examples/complete-workflow.ts for end-to-end flow\n');

  console.log('🔗 Resources:\n');
  console.log('• Documentation: README.md');
  console.log('• Type Definitions: src/types/');
  console.log('• Source Code: src/\n');
}

// Run the demo
runDemo().catch((error) => {
  console.error('\n❌ Demo failed:', error.message);
  if (error.stack) {
    console.error('\nStack trace:');
    console.error(error.stack);
  }
  process.exit(1);
});
