/**
 * Prompt Builder - Constructs expert prompts for Claude to generate specialized interview questions
 * This is the MOST CRITICAL component - the quality of questions depends heavily on this prompt
 */

import { ParsedCV, InterviewTranscript } from '../types/index.js';
import { TranscriptAnalyzer, TranscriptAnalysis } from '../analyzers/transcriptAnalyzer.js';

export class PromptBuilder {
  private transcriptAnalyzer: TranscriptAnalyzer;

  constructor() {
    this.transcriptAnalyzer = new TranscriptAnalyzer();
  }

  /**
   * Build the complete prompt for question generation
   */
  buildPrompt(cv: ParsedCV, transcript?: InterviewTranscript): string {
    const cvSummary = this.buildCVSummary(cv);
    const transcriptContext = transcript ? this.buildTranscriptContext(transcript) : '';
    const instructions = this.buildInstructions(cv, transcript);
    const examples = this.buildExamples();
    const outputFormat = this.buildOutputFormat();

    return `You are an expert technical interviewer and recruitment consultant specializing in creating highly personalized, depth-focused interview questions.

${cvSummary}
${transcriptContext}
${instructions}
${examples}
${outputFormat}`;
  }

  /**
   * Build CV summary section
   */
  private buildCVSummary(cv: ParsedCV): string {
    const { structured, metadata, rawText } = cv;

    let summary = `# CANDIDATE CV

## RAW CV TEXT:
${rawText}

## STRUCTURED DATA:
- **Name:** ${structured.name || 'Not provided'}
- **Seniority:** ${metadata.seniorityLevel} (${metadata.yearsOfExperience} years experience)
- **Primary Role:** ${metadata.primaryRole}
- **Top Skills:** ${metadata.topSkills.join(', ')}
${metadata.industryExperience.length > 0 ? `- **Industries:** ${metadata.industryExperience.join(', ')}` : ''}

## RECENT EXPERIENCE:
${structured.experience
  .slice(0, 3)
  .map(
    (exp, idx) => `
### ${idx + 1}. ${exp.title} at ${exp.company} (${exp.duration})
- **Technologies:** ${exp.technologies.join(', ')}
- **Key Achievements:**
${exp.achievements.slice(0, 2).map((a) => `  - ${a}`).join('\n')}
${exp.responsibilities.length > 0 ? `- **Responsibilities:** ${exp.responsibilities.slice(0, 2).join('; ')}` : ''}
`
  )
  .join('\n')}

## EDUCATION:
${structured.education
  .slice(0, 2)
  .map((edu) => `- ${edu.degree} in ${edu.field}, ${edu.institution} (${edu.graduationDate})`)
  .join('\n')}
`;

    if (structured.projects && structured.projects.length > 0) {
      summary += `\n## KEY PROJECTS:\n${structured.projects
        .slice(0, 3)
        .map(
          (proj) => `
- **${proj.name}:** ${proj.description}
  - Tech Stack: ${proj.technologies.join(', ')}
`
        )
        .join('\n')}`;
    }

    if (structured.summary) {
      summary += `\n## CANDIDATE SUMMARY:\n${structured.summary}\n`;
    }

    return summary;
  }

  /**
   * Build transcript context section
   */
  private buildTranscriptContext(transcript: InterviewTranscript): string {
    const analysis: TranscriptAnalysis = this.transcriptAnalyzer.analyzeTranscript(transcript);

    let context = `\n# PREVIOUS INTERVIEW TRANSCRIPT

## INTERVIEW METADATA:
- **Date:** ${transcript.date}
- **Duration:** ${transcript.duration} minutes
- **Total Exchanges:** ${transcript.exchanges.length}

## TRANSCRIPT ANALYSIS:
${analysis.summary}

## TOPICS ALREADY COVERED:
${analysis.topicsCovered.map((topic) => `- ${topic}`).join('\n')}

## AREAS OF STRENGTH:
${analysis.areasOfStrength.map((strength) => `- ${strength}`).join('\n')}

## AREAS NEEDING DEEPER EXPLORATION:
${analysis.areasOfWeakness.map((weakness) => `- ${weakness}`).join('\n')}

## GAPS TO EXPLORE:
${analysis.gapsToExplore.map((gap) => `- ${gap}`).join('\n')}

## RECOMMENDED FOLLOW-UPS:
${analysis.recommendedFollowUps.map((followUp) => `- ${followUp}`).join('\n')}

## SAMPLE EXCHANGES (First 5):
${transcript.exchanges
  .slice(0, 10)
  .map((ex) => `**${ex.speaker.toUpperCase()}:** ${ex.text}`)
  .join('\n\n')}
`;

    return context;
  }

  /**
   * Build instructions section
   */
  private buildInstructions(cv: ParsedCV, transcript?: InterviewTranscript): string {
    const { metadata } = cv;

    let instructions = `\n# YOUR TASK

Generate 15-25 specialized interview questions for this specific candidate. Your questions MUST:

## CORE REQUIREMENTS:
1. **Reference specific CV details** - Quote projects, companies, technologies, achievements
2. **Adapt to seniority level** (${metadata.seniorityLevel} - ${metadata.yearsOfExperience} years)
3. **Probe depth, not breadth** - Deep dive into 3-5 key experiences rather than surface-level coverage
4. **Connect experiences** - Find patterns and transitions across different roles
5. **Be impossibly specific** - Generic questions are FORBIDDEN
6. **Include detailed follow-ups** - 2-3 follow-up questions per main question
`;

    if (transcript) {
      instructions += `7. **Avoid repetition** - DO NOT ask about topics already thoroughly covered in the previous interview
8. **Follow up on weak areas** - Probe topics where the candidate struggled or gave incomplete answers
9. **Fill gaps** - Focus on important areas not yet discussed
`;
    }

    instructions += `
## CATEGORY DISTRIBUTION:
- **Technical:** 40-50% (specific to their tech stack: ${metadata.topSkills.slice(0, 5).join(', ')})
- **Behavioral:** 20-30% (tied to actual experiences from their CV)
- **Project Deep Dives:** 15-20% (probe their most impressive/recent work)
- **Problem Solving:** 10-15% (role-specific scenarios based on their domain)
`;

    if (metadata.seniorityLevel === 'senior' || metadata.seniorityLevel === 'principal' || metadata.seniorityLevel === 'executive') {
      instructions += `- **Leadership/System Design:** 10-15% (appropriate for ${metadata.seniorityLevel} level)\n`;
    }

    instructions += `
## DIFFICULTY CALIBRATION:
`;

    switch (metadata.seniorityLevel) {
      case 'entry':
        instructions += `- Entry level: Focus on implementation details, learning process, growth mindset
- Ask about specific code they've written, debugging experiences, learning from mistakes
- Avoid system design; focus on component-level thinking\n`;
        break;
      case 'mid':
        instructions += `- Mid level: Focus on architecture decisions, trade-offs, end-to-end ownership
- Ask about design choices, performance optimization, cross-functional collaboration
- Include some system design for scalability within their domain\n`;
        break;
      case 'senior':
        instructions += `- Senior level: Focus on system design, team impact, technical leadership
- Ask about architectural decisions, mentoring, handling ambiguity
- Probe business alignment and long-term technical vision\n`;
        break;
      case 'principal':
        instructions += `- Principal level: Focus on org-wide impact, technical strategy, thought leadership
- Ask about influencing without authority, setting technical direction
- Probe multi-team/multi-system challenges and organizational scaling\n`;
        break;
      case 'executive':
        instructions += `- Executive level: Focus on business strategy, organizational impact, industry vision
- Ask about company-wide technical decisions, team building at scale
- Probe strategic thinking and long-term technology roadmaps\n`;
        break;
    }

    return instructions;
  }

  /**
   * Build examples section
   */
  private buildExamples(): string {
    return `
# EXAMPLES OF GOOD VS BAD QUESTIONS

## ✅ GOOD QUESTION (Specific to CV):
"You implemented ML systems serving 7,000+ pharmacies at Sobrus. Walk me through the hardest part of deploying models to such a heterogeneous environment. How did you handle version control and model updates across that many deployments?"

**Why it's good:** Specific numbers, specific company, asks about real challenges, technical depth

## ❌ BAD QUESTION (Generic):
"Tell me about a time you worked with machine learning."

**Why it's bad:** Could ask anyone, no CV reference, surface-level, boring

---

## ✅ GOOD QUESTION (Connects experiences):
"I notice you've built email systems at both Sobrus (pharmacy workflow) and InboxAI (SaaS product). How did your understanding of email deliverability challenges in healthcare inform your architecture decisions at InboxAI?"

**Why it's good:** Connects two experiences, shows careful CV reading, asks for knowledge transfer

## ❌ BAD QUESTION (Surface-level):
"What projects have you worked on involving email?"

**Why it's bad:** Doesn't use CV details, asks them to repeat their CV

---

## ✅ GOOD QUESTION (Probes gap/transition):
"You transitioned from blockchain development at Lakhraim to AI research at EDF. That's a significant pivot - what drove that decision, and what skills from blockchain transferred unexpectedly well to AI work?"

**Why it's good:** Identifies career transition, asks "why", probes skill transferability

## ❌ BAD QUESTION (Generic):
"Why did you change jobs?"

**Why it's bad:** Too generic, doesn't acknowledge the specific transition

---

## ✅ GOOD QUESTION (Technical depth):
"Your InboxAI project uses Supabase for the backend. Walk me through why you chose Supabase over a traditional PostgreSQL + separate auth layer. What were the trade-offs, and have you hit any scalability constraints?"

**Why it's good:** Names specific technology from CV, asks for reasoning, probes trade-offs and limits

## ❌ BAD QUESTION (Generic):
"What databases have you worked with?"

**Why it's bad:** Asks them to list, no depth, ignores CV details
`;
  }

  /**
   * Build output format section
   */
  private buildOutputFormat(): string {
    return `
# OUTPUT FORMAT

Return ONLY valid JSON in this exact structure (no markdown code blocks, no preamble, no explanations):

{
  "questions": [
    {
      "id": "q1",
      "category": "technical",
      "question": "You mentioned building a 'real-time fraud detection system achieving sub-100ms latency' at Stripe. Walk me through your approach to the latency constraint - what was the critical path, and how did you optimize it?",
      "context": {
        "derivedFrom": "Work experience at Stripe",
        "cvReference": "Built real-time fraud detection system with sub-100ms latency requirement"
      },
      "rationale": "Tests depth of distributed systems knowledge and ability to work under hard latency constraints - critical for senior backend roles",
      "followUps": [
        "What monitoring did you implement to ensure latency SLAs?",
        "If you had to process 10x the throughput, where would the bottleneck appear?",
        "How did you handle the accuracy vs. latency trade-off?"
      ],
      "evaluation": {
        "whatToLookFor": [
          "Specific architectural choices (e.g., cache layers, async processing)",
          "Mentions p99 latency, not just average",
          "Discusses trade-offs made"
        ],
        "redFlags": [
          "Vague answers like 'we just optimized the code'",
          "Doesn't mention monitoring/observability",
          "Can't explain why 100ms was the target"
        ],
        "excellentAnswer": "Candidate explains critical path analysis, specific bottlenecks found (e.g., database queries), solutions implemented (e.g., Redis cache, denormalization), and how they validated the improvement"
      },
      "metadata": {
        "difficulty": 4,
        "estimatedTime": 8,
        "priority": "must_ask",
        "tags": ["distributed_systems", "performance", "real_time"]
      }
    }
  ]
}

**CRITICAL:** Generate the questions now. Remember:
- ONLY return valid JSON
- NO markdown code blocks
- NO explanations or preamble
- Every question MUST reference specific CV details
- Questions must be impossibly specific to THIS candidate
`;
  }
}
