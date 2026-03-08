/**
 * Example: Red Flag Detection
 *
 * Demonstrates how to use the RedFlagDetector to analyze CVs
 * for concerning patterns and generate targeted interview questions.
 */

import 'dotenv/config';
import { QuestionGenerator, RedFlagDetector } from '../src/index.js';

async function detectRedFlagsExample() {
  console.log('🚩 Red Flag Detection Example\n');

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not set in .env file');
  }

  // Sample CV with some red flags
  const cvText = `
SARAH JOHNSON
Senior Full-Stack Engineer

CONTACT
Email: sarah.johnson@email.com
Phone: (555) 123-4567

EXPERIENCE

Senior Full-Stack Engineer | Tech Startup Inc. | Jan 2023 - May 2023
- Developed web applications using React and Node.js
- Worked with MongoDB and PostgreSQL databases
- Participated in agile sprints and code reviews

Software Engineer | Digital Solutions Co. | Aug 2022 - Dec 2022
- Built REST APIs and microservices
- Implemented authentication systems
- Collaborated with design team

Senior Developer | Innovation Labs | Mar 2022 - Jul 2022
- Developed features for mobile app
- Worked on backend infrastructure
- Assisted with deployment processes

Full-Stack Developer | WebCorp | Jun 2021 - Feb 2022
- Created responsive web interfaces
- Integrated third-party APIs
- Participated in team meetings

Junior Developer | StartupXYZ | Jan 2021 - May 2021
- Wrote code for various features
- Fixed bugs in existing codebase
- Helped with testing

EDUCATION
Bachelor of Science in Computer Science
State University, 2020

SKILLS
JavaScript, TypeScript, Python, Java, C++, C#, Ruby, PHP, Swift, Kotlin,
React, Angular, Vue, Node.js, Express, Django, Flask, Spring Boot, .NET,
MongoDB, PostgreSQL, MySQL, Redis, Docker, Kubernetes, AWS, Azure, GCP,
CI/CD, Git, Agile, Scrum, REST, GraphQL, Microservices, TDD
  `;

  console.log('📄 Analyzing CV...\n');

  // Step 1: Parse the CV
  const generator = new QuestionGenerator({ apiKey });
  const result = await generator.generateQuestions({
    type: 'text',
    content: cvText,
  });

  console.log(`✅ CV Parsed: ${result.candidateName}\n`);

  // Step 2: Run red flag detection
  const redFlagDetector = new RedFlagDetector(apiKey);
  const analysis = await redFlagDetector.detectRedFlags(result.parsedCV);

  console.log('=' .repeat(60));
  console.log('RED FLAG ANALYSIS REPORT');
  console.log('=' .repeat(60));
  console.log(`Candidate: ${analysis.candidateName}`);
  console.log(`Analyzed: ${new Date(analysis.analyzedAt).toLocaleString()}`);
  console.log(`Overall Severity: ${analysis.overallSeverity.toUpperCase()}`);
  console.log('\n' + analysis.summary + '\n');
  console.log(analysis.recommendedAction + '\n');

  console.log('=' .repeat(60));
  console.log('PRIORITY FLAGS (Top 3)');
  console.log('=' .repeat(60));

  analysis.priorityFlags.forEach((flag, index) => {
    console.log(`\n${index + 1}. ${flag.type.replace(/_/g, ' ').toUpperCase()}`);
    console.log(`   Severity: ${flag.severity}`);
    console.log(`   Confidence: ${(flag.confidence * 100).toFixed(0)}%`);
    console.log(`   Evidence: ${flag.evidence}`);
    console.log(`   Analysis: ${flag.analysis}`);
    console.log(`\n   💬 Suggested Question:`);
    console.log(`   "${flag.suggestedQuestion}"\n`);

    if (flag.alternativeQuestions.length > 0) {
      console.log(`   Alternative questions:`);
      flag.alternativeQuestions.forEach((q, i) => {
        console.log(`   ${i + 1}) "${q}"`);
      });
    }

    if (flag.mitigatingFactors && flag.mitigatingFactors.length > 0) {
      console.log(`\n   ⚖️  Mitigating factors:`);
      flag.mitigatingFactors.forEach((f) => console.log(`   - ${f}`));
    }
  });

  console.log('\n' + '=' .repeat(60));
  console.log(`ALL FLAGS DETECTED (${analysis.flags.length} total)`);
  console.log('=' .repeat(60));

  const flagsByCategory = analysis.flags.reduce((acc, flag) => {
    if (!acc[flag.category]) acc[flag.category] = [];
    acc[flag.category].push(flag);
    return acc;
  }, {} as Record<string, typeof analysis.flags>);

  Object.entries(flagsByCategory).forEach(([category, flags]) => {
    console.log(`\n${category.toUpperCase()}:`);
    flags.forEach((flag) => {
      console.log(`  • ${flag.type.replace(/_/g, ' ')} [${flag.severity}]`);
    });
  });

  console.log('\n' + '=' .repeat(60));
  console.log('INTEGRATION WITH QUESTION GENERATOR');
  console.log('=' .repeat(60));

  // Show how red flags can inform question generation
  console.log('\nGenerated questions that can probe these red flags:\n');

  const relevantQuestions = result.questions.filter(
    (q) =>
      q.category === 'behavioral' ||
      q.category === 'career' ||
      q.question.toLowerCase().includes('role') ||
      q.question.toLowerCase().includes('career') ||
      q.question.toLowerCase().includes('transition')
  );

  relevantQuestions.slice(0, 3).forEach((q, i) => {
    console.log(`${i + 1}. ${q.question}`);
    console.log(`   Category: ${q.category} | Priority: ${q.priority}`);
    console.log(`   Rationale: ${q.context.rationale}\n`);
  });

  console.log('=' .repeat(60));
  console.log('✅ Red flag detection complete!');
  console.log('=' .repeat(60));
}

// Run the example
detectRedFlagsExample().catch((error) => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});
