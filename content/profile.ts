/**
 * PUBLIC CONTENT. Everything in content/ is shipped to the browser.
 *
 * Rules for this directory:
 *   - No client or colleague names. Clients are described by sector and size.
 *   - No internal evidence IDs, source hashes, uncertainty scores, file paths,
 *     meeting titles, or redaction notes.
 *   - No credentials, endpoints, or internal hostnames.
 *   - Titles and dates come from the current resume, not from the old site.
 *
 * The private source and approval records live outside this checkout.
 */

export const profile = {
  name: 'Ahamed Fofana',
  location: 'New York, NY',
  email: 'af4074@nyu.edu',
  linkedin: 'https://www.linkedin.com/in/ahamedfofana/',
  github: 'https://github.com/ahamedfo',
  youtube: 'https://www.youtube.com/@Ahamed_Ai',

  /** First viewport. States the work, not an aspiration. */
  headline: 'I build AI agents, study how they fail, and share what I learn.',

  supportingLine:
    'AI engineering, cybersecurity research, and teaching, from New York.',

  /** Two short paragraphs under the headline. */
  intro: [
    'I am an AI Forward Deployed Engineer in IBM Client Engineering. I work with clients to turn a messy process into something they can build, test, and use. That includes agent workflows, custom MCP tools, live demos, and checks that make the results easier to trust.',
    'Outside IBM, I research open-source AI supply-chain security with NYU NSOC, focusing on model-loading risks in the Hugging Face ecosystem. I previously studied multi-agent orchestration and model quantization at Queen Mary University of London, and I am finishing an MS in Cybersecurity at NYU.',
  ],

  /**
   * Resume download is intentionally absent. The current resume names clients,
   * so it cannot be published until a client-anonymous version is prepared.
   * Tracked in the private unresolved-items list.
   */
  resumeDownload: null as string | null,
}

export type SkillGroup = { group: string; items: string[] }

export const skills: SkillGroup[] = [
  {
    group: 'Agents',
    items: [
      'Multi-agent orchestration',
      'watsonx Orchestrate ADK',
      'Model Context Protocol',
      'ReAct',
      'Tool calling',
      'LangGraph',
      'RAG',
      'LLM evaluation',
    ],
  },
  {
    group: 'Security and reliability',
    items: [
      'Threat modeling',
      'Tool-use policy enforcement',
      'Human-in-the-loop approvals',
      'Agent telemetry and audit logging',
      'Source-grounded validation',
      'Cloud security (AWS)',
    ],
  },
  {
    group: 'Engineering',
    items: ['Python', 'Java', 'JavaScript', 'Kafka and Flink', 'API integration', 'Splunk', 'CI/CD'],
  },
  {
    group: 'Certifications',
    items: [
      'CISSP (June 2025)',
      'Security+ (January 2025)',
      'AI Red Teaming Training (SAFE, 2025)',
    ],
  },
]

export const education = [
  {
    school: 'New York University, Tandon School of Engineering',
    degree: 'MS, Cybersecurity',
    note: 'GPA 4.0',
    location: 'New York, NY',
  },
  {
    school: 'University at Buffalo, School of Engineering',
    degree: 'BS, Computer Science (Machine Learning)',
    note: 'GPA 3.8 / 4.0',
    location: 'Buffalo, NY',
  },
]

export const languages = ['Arabic (conversational)', 'French (conversational)']
