/**
 * Comprehensive Job Categories and Titles for Web3 Hiring
 */

export type JobCategory = 
  | 'engineering'
  | 'leadership'
  | 'product'
  | 'design'
  | 'marketing'
  | 'community'
  | 'operations'
  | 'research'
  | 'security'
  | 'legal'
  | 'finance'
  | 'data'
  | 'ai';

export interface JobTitle {
  id: string;
  title: string;
  category: JobCategory;
  level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  avgSalary?: { min: number; max: number }; // Annual USD
  commonSkills: string[];
  description: string;
}

export const JOB_TITLES: JobTitle[] = [
  // ============================================
  // ENGINEERING
  // ============================================
  {
    id: 'solidity-dev',
    title: 'Solidity Developer',
    category: 'engineering',
    level: 'mid',
    avgSalary: { min: 80000, max: 180000 },
    commonSkills: ['Solidity', 'Hardhat', 'Foundry', 'EVM', 'DeFi'],
    description: 'Build and audit smart contracts in Solidity'
  },
  {
    id: 'rust-dev',
    title: 'Rust/Blockchain Developer',
    category: 'engineering',
    level: 'senior',
    avgSalary: { min: 100000, max: 200000 },
    commonSkills: ['Rust', 'Substrate', 'Solana', 'Near', 'Move'],
    description: 'Build blockchain infrastructure and smart contracts in Rust'
  },
  {
    id: 'fullstack-web3',
    title: 'Full-stack Web3 Developer',
    category: 'engineering',
    level: 'mid',
    avgSalary: { min: 90000, max: 160000 },
    commonSkills: ['React', 'TypeScript', 'wagmi', 'viem', 'Next.js', 'Node.js'],
    description: 'Build dApps and Web3 frontends'
  },
  {
    id: 'backend-blockchain',
    title: 'Backend/Blockchain Engineer',
    category: 'engineering',
    level: 'senior',
    avgSalary: { min: 100000, max: 180000 },
    commonSkills: ['Node.js', 'Python', 'Go', 'GraphQL', 'Indexers'],
    description: 'Build backend services and blockchain infrastructure'
  },
  {
    id: 'protocol-engineer',
    title: 'Protocol Engineer',
    category: 'engineering',
    level: 'senior',
    avgSalary: { min: 120000, max: 250000 },
    commonSkills: ['Solidity', 'Rust', 'System Design', 'Cryptography', 'Economics'],
    description: 'Design and implement blockchain protocols'
  },
  {
    id: 'devops-engineer',
    title: 'DevOps/Infrastructure Engineer',
    category: 'engineering',
    level: 'mid',
    avgSalary: { min: 90000, max: 170000 },
    commonSkills: ['Docker', 'K8s', 'AWS', 'Nodes', 'Monitoring'],
    description: 'Manage blockchain nodes and infrastructure'
  },

  // ============================================
  // LEADERSHIP & EXECUTIVE
  // ============================================
  {
    id: 'cto',
    title: 'Chief Technology Officer (CTO)',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 180000, max: 400000 },
    commonSkills: ['Technical Leadership', 'Architecture', 'Team Building', 'Strategy'],
    description: 'Lead technical vision and engineering organization'
  },
  {
    id: 'coo',
    title: 'Chief Operating Officer (COO)',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 160000, max: 350000 },
    commonSkills: ['Operations', 'Process Management', 'Team Coordination', 'Strategy'],
    description: 'Oversee day-to-day operations and execution'
  },
  {
    id: 'cmo',
    title: 'Chief Marketing Officer (CMO)',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 150000, max: 300000 },
    commonSkills: ['Marketing Strategy', 'Brand Building', 'Growth', 'PR'],
    description: 'Lead marketing strategy and brand development'
  },
  {
    id: 'head-of-engineering',
    title: 'Head of Engineering',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 160000, max: 300000 },
    commonSkills: ['Engineering Leadership', 'Hiring', 'Architecture', 'Mentoring'],
    description: 'Lead engineering team and technical direction'
  },
  {
    id: 'head-of-growth',
    title: 'Head of Growth',
    category: 'leadership',
    level: 'lead',
    avgSalary: { min: 130000, max: 250000 },
    commonSkills: ['Growth Hacking', 'Analytics', 'Marketing', 'Community'],
    description: 'Drive user acquisition and retention'
  },

  // ============================================
  // PRODUCT & PROJECT MANAGEMENT
  // ============================================
  {
    id: 'product-manager',
    title: 'Product Manager',
    category: 'product',
    level: 'mid',
    avgSalary: { min: 100000, max: 180000 },
    commonSkills: ['Product Strategy', 'User Research', 'Roadmapping', 'Stakeholder Management'],
    description: 'Define product vision and coordinate development'
  },
  {
    id: 'technical-pm',
    title: 'Technical Product Manager',
    category: 'product',
    level: 'senior',
    avgSalary: { min: 110000, max: 200000 },
    commonSkills: ['Technical Background', 'Product Strategy', 'Smart Contracts', 'UX'],
    description: 'Bridge technical and product for Web3 products'
  },
  {
    id: 'project-manager',
    title: 'Project Manager',
    category: 'product',
    level: 'mid',
    avgSalary: { min: 80000, max: 140000 },
    commonSkills: ['Agile', 'Scrum', 'JIRA', 'Communication', 'Planning'],
    description: 'Coordinate projects and ensure timely delivery'
  },
  {
    id: 'program-manager',
    title: 'Program Manager',
    category: 'product',
    level: 'senior',
    avgSalary: { min: 110000, max: 180000 },
    commonSkills: ['Program Management', 'Strategic Planning', 'Cross-functional Leadership'],
    description: 'Oversee multiple projects and strategic initiatives'
  },

  // ============================================
  // DESIGN
  // ============================================
  {
    id: 'product-designer',
    title: 'Product Designer (UI/UX)',
    category: 'design',
    level: 'mid',
    avgSalary: { min: 70000, max: 130000 },
    commonSkills: ['Figma', 'User Research', 'Prototyping', 'Design Systems'],
    description: 'Design user interfaces and experiences'
  },
  {
    id: 'brand-designer',
    title: 'Brand Designer',
    category: 'design',
    level: 'mid',
    avgSalary: { min: 60000, max: 120000 },
    commonSkills: ['Branding', 'Illustration', 'Adobe Suite', 'Motion Graphics'],
    description: 'Create brand identity and visual assets'
  },
  {
    id: 'nft-artist',
    title: 'NFT Artist / 3D Designer',
    category: 'design',
    level: 'mid',
    avgSalary: { min: 50000, max: 150000 },
    commonSkills: ['3D Modeling', 'Blender', 'Cinema 4D', 'NFTs', 'Generative Art'],
    description: 'Create NFT collections and 3D assets'
  },

  // ============================================
  // MARKETING & GROWTH
  // ============================================
  {
    id: 'growth-marketer',
    title: 'Growth Marketer',
    category: 'marketing',
    level: 'mid',
    avgSalary: { min: 70000, max: 130000 },
    commonSkills: ['SEO', 'Content Marketing', 'Analytics', 'A/B Testing'],
    description: 'Drive user acquisition and growth'
  },
  {
    id: 'content-writer',
    title: 'Content Writer / Copywriter',
    category: 'marketing',
    level: 'entry',
    avgSalary: { min: 40000, max: 90000 },
    commonSkills: ['Writing', 'SEO', 'Technical Writing', 'Storytelling'],
    description: 'Create marketing content and documentation'
  },
  {
    id: 'social-media-manager',
    title: 'Social Media Manager',
    category: 'marketing',
    level: 'mid',
    avgSalary: { min: 50000, max: 100000 },
    commonSkills: ['Twitter', 'Discord', 'Content Creation', 'Analytics'],
    description: 'Manage social media presence and engagement'
  },
  {
    id: 'shiller',
    title: 'Crypto Shiller / KOL Manager',
    category: 'marketing',
    level: 'entry',
    avgSalary: { min: 30000, max: 80000 },
    commonSkills: ['Twitter', 'Telegram', 'Influence', 'Community Building'],
    description: 'Promote projects and manage KOL relationships'
  },
  {
    id: 'influencer-marketing',
    title: 'Influencer Marketing Manager',
    category: 'marketing',
    level: 'mid',
    avgSalary: { min: 60000, max: 120000 },
    commonSkills: ['Partnership Management', 'Negotiation', 'Campaign Management'],
    description: 'Coordinate with crypto influencers and KOLs'
  },
  {
    id: 'pr-manager',
    title: 'PR / Communications Manager',
    category: 'marketing',
    level: 'senior',
    avgSalary: { min: 80000, max: 150000 },
    commonSkills: ['Public Relations', 'Media Relations', 'Crisis Management'],
    description: 'Manage public relations and press'
  },

  // ============================================
  // COMMUNITY
  // ============================================
  {
    id: 'community-manager',
    title: 'Community Manager',
    category: 'community',
    level: 'mid',
    avgSalary: { min: 50000, max: 100000 },
    commonSkills: ['Discord', 'Telegram', 'Community Building', 'Moderation'],
    description: 'Build and manage community engagement'
  },
  {
    id: 'discord-moderator',
    title: 'Discord Moderator',
    category: 'community',
    level: 'entry',
    avgSalary: { min: 20000, max: 50000 },
    commonSkills: ['Discord', 'Moderation', 'Customer Support'],
    description: 'Moderate Discord server and support users'
  },
  {
    id: 'ambassador',
    title: 'Community Ambassador',
    category: 'community',
    level: 'entry',
    avgSalary: { min: 10000, max: 40000 },
    commonSkills: ['Community Building', 'Event Organization', 'Outreach'],
    description: 'Represent project in local communities'
  },
  {
    id: 'developer-advocate',
    title: 'Developer Advocate',
    category: 'community',
    level: 'senior',
    avgSalary: { min: 90000, max: 160000 },
    commonSkills: ['Technical Writing', 'Public Speaking', 'Developer Relations'],
    description: 'Support and advocate for developer community'
  },

  // ============================================
  // OPERATIONS
  // ============================================
  {
    id: 'operations-manager',
    title: 'Operations Manager',
    category: 'operations',
    level: 'senior',
    avgSalary: { min: 90000, max: 150000 },
    commonSkills: ['Process Optimization', 'Team Coordination', 'Project Management'],
    description: 'Streamline operations and coordinate teams'
  },
  {
    id: 'dao-operator',
    title: 'DAO Operations Lead',
    category: 'operations',
    level: 'mid',
    avgSalary: { min: 70000, max: 130000 },
    commonSkills: ['DAO Governance', 'Snapshot', 'Tally', 'Community Coordination'],
    description: 'Manage DAO operations and governance'
  },
  {
    id: 'treasury-manager',
    title: 'Treasury Manager',
    category: 'operations',
    level: 'senior',
    avgSalary: { min: 90000, max: 160000 },
    commonSkills: ['Treasury Management', 'DeFi', 'Finance', 'Multi-sig'],
    description: 'Manage DAO/protocol treasury'
  },
  {
    id: 'hr-recruiter',
    title: 'HR / Technical Recruiter',
    category: 'operations',
    level: 'mid',
    avgSalary: { min: 60000, max: 120000 },
    commonSkills: ['Recruiting', 'Talent Sourcing', 'Interviewing', 'HR'],
    description: 'Recruit and hire talent for Web3 teams'
  },

  // ============================================
  // RESEARCH & ANALYSIS
  // ============================================
  {
    id: 'research-analyst',
    title: 'Research Analyst',
    category: 'research',
    level: 'mid',
    avgSalary: { min: 70000, max: 140000 },
    commonSkills: ['Research', 'Data Analysis', 'Writing', 'DeFi'],
    description: 'Conduct research on protocols and markets'
  },
  {
    id: 'tokenomics-designer',
    title: 'Tokenomics Designer',
    category: 'research',
    level: 'senior',
    avgSalary: { min: 100000, max: 200000 },
    commonSkills: ['Economics', 'Game Theory', 'Token Design', 'Modeling'],
    description: 'Design token economics and incentive mechanisms'
  },
  {
    id: 'economist',
    title: 'Crypto Economist',
    category: 'research',
    level: 'senior',
    avgSalary: { min: 110000, max: 220000 },
    commonSkills: ['Economics', 'Statistics', 'Modeling', 'Research'],
    description: 'Economic research and protocol design'
  },
  {
    id: 'cryptographer',
    title: 'Cryptographer',
    category: 'research',
    level: 'senior',
    avgSalary: { min: 120000, max: 250000 },
    commonSkills: ['Cryptography', 'Mathematics', 'ZKP', 'Research'],
    description: 'Design cryptographic systems and protocols'
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    category: 'data',
    level: 'mid',
    avgSalary: { min: 70000, max: 130000 },
    commonSkills: ['SQL', 'Python', 'Dune Analytics', 'Dashboards'],
    description: 'Analyze on-chain and off-chain data'
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    category: 'data',
    level: 'senior',
    avgSalary: { min: 100000, max: 180000 },
    commonSkills: ['Machine Learning', 'Python', 'Statistics', 'Blockchain Data'],
    description: 'Build data models and ML systems'
  },

  // ============================================
  // SECURITY & AUDITING
  // ============================================
  {
    id: 'security-auditor',
    title: 'Smart Contract Auditor',
    category: 'security',
    level: 'senior',
    avgSalary: { min: 120000, max: 250000 },
    commonSkills: ['Solidity', 'Security', 'Auditing', 'Fuzzing'],
    description: 'Audit smart contracts for vulnerabilities'
  },
  {
    id: 'security-engineer',
    title: 'Security Engineer',
    category: 'security',
    level: 'senior',
    avgSalary: { min: 110000, max: 220000 },
    commonSkills: ['Security', 'Penetration Testing', 'Infrastructure', 'DevSecOps'],
    description: 'Secure infrastructure and applications'
  },
  {
    id: 'bug-hunter',
    title: 'Bug Bounty Hunter',
    category: 'security',
    level: 'mid',
    avgSalary: { min: 50000, max: 200000 },
    commonSkills: ['Security Research', 'Smart Contracts', 'Exploitation'],
    description: 'Find vulnerabilities in smart contracts'
  },

  // ============================================
  // LEGAL & COMPLIANCE
  // ============================================
  {
    id: 'legal-counsel',
    title: 'Legal Counsel',
    category: 'legal',
    level: 'senior',
    avgSalary: { min: 120000, max: 250000 },
    commonSkills: ['Law', 'Regulatory Compliance', 'Contracts', 'Crypto Law'],
    description: 'Provide legal guidance for crypto projects'
  },
  {
    id: 'compliance-officer',
    title: 'Compliance Officer',
    category: 'legal',
    level: 'senior',
    avgSalary: { min: 100000, max: 180000 },
    commonSkills: ['Compliance', 'KYC/AML', 'Regulations', 'Risk Management'],
    description: 'Ensure regulatory compliance'
  },

  // ============================================
  // FINANCE
  // ============================================
  {
    id: 'cfo',
    title: 'Chief Financial Officer (CFO)',
    category: 'finance',
    level: 'executive',
    avgSalary: { min: 150000, max: 350000 },
    commonSkills: ['Finance', 'Accounting', 'Fundraising', 'Strategy'],
    description: 'Lead financial strategy and operations'
  },
  {
    id: 'financial-analyst',
    title: 'Financial Analyst',
    category: 'finance',
    level: 'mid',
    avgSalary: { min: 70000, max: 130000 },
    commonSkills: ['Financial Analysis', 'Modeling', 'Excel', 'Reporting'],
    description: 'Analyze financial performance and metrics'
  },
  {
    id: 'accountant',
    title: 'Crypto Accountant',
    category: 'finance',
    level: 'mid',
    avgSalary: { min: 60000, max: 120000 },
    commonSkills: ['Accounting', 'Crypto Taxes', 'Bookkeeping', 'Compliance'],
    description: 'Manage crypto accounting and taxes'
  },

  // ============================================
  // EXECUTIVE / FOUNDING (expanded)
  // ============================================
  {
    id: 'ceo',
    title: 'Chief Executive Officer (CEO)',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 180000, max: 500000 },
    commonSkills: ['Vision', 'Fundraising', 'Governance', 'Go-to-market'],
    description: 'Own protocol vision, fundraising and governance'
  },
  {
    id: 'cio',
    title: 'Chief Information Officer (CIO)',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 150000, max: 320000 },
    commonSkills: ['IT Strategy', 'Systems', 'Security', 'Vendor Management'],
    description: 'Own internal systems, data and IT strategy'
  },
  {
    id: 'cpo',
    title: 'Chief Product Officer (CPO)',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 160000, max: 340000 },
    commonSkills: ['Product Strategy', 'Discovery', 'Roadmapping', 'Leadership'],
    description: 'Own product strategy across the protocol and app'
  },
  {
    id: 'cbo',
    title: 'Chief Business / BD Officer',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 140000, max: 320000 },
    commonSkills: ['Partnerships', 'Negotiation', 'Ecosystem', 'Revenue'],
    description: 'Own partnerships, listings and revenue lines'
  },
  {
    id: 'chief-of-staff',
    title: 'Chief of Staff',
    category: 'leadership',
    level: 'lead',
    avgSalary: { min: 110000, max: 220000 },
    commonSkills: ['Operations', 'Strategy', 'Comms', 'Execution'],
    description: 'Run founder-level execution and cross-team priorities'
  },
  {
    id: 'head-of-ai',
    title: 'Head of AI',
    category: 'leadership',
    level: 'executive',
    avgSalary: { min: 170000, max: 380000 },
    commonSkills: ['AI Strategy', 'LLMs', 'MLOps', 'Team Building'],
    description: 'Own AI strategy, agents and internal automation'
  },

  // ============================================
  // TOKEN LAUNCH & CAPITAL MARKETS
  // ============================================
  {
    id: 'ico-manager',
    title: 'ICO / IDO Launch Manager',
    category: 'finance',
    level: 'senior',
    avgSalary: { min: 90000, max: 220000 },
    commonSkills: ['Token Launch', 'Launchpads', 'Whitelists', 'Investor Relations'],
    description: 'Run token sale rounds end to end across launchpads'
  },
  {
    id: 'ido-community-lead',
    title: 'IDO Community & Whitelist Lead',
    category: 'community',
    level: 'mid',
    avgSalary: { min: 45000, max: 110000 },
    commonSkills: ['Whitelist Ops', 'Discord', 'Zealy', 'Sybil Screening'],
    description: 'Run sale whitelists, quests and sybil screening'
  },
  {
    id: 'market-maker',
    title: 'Market Maker / Liquidity Manager',
    category: 'finance',
    level: 'senior',
    avgSalary: { min: 110000, max: 300000 },
    commonSkills: ['Market Making', 'Liquidity', 'DEX/CEX Ops', 'Risk'],
    description: 'Manage listings, liquidity depth and market making desks'
  },
  {
    id: 'ir-manager',
    title: 'Investor Relations Manager',
    category: 'finance',
    level: 'senior',
    avgSalary: { min: 90000, max: 190000 },
    commonSkills: ['Fundraising', 'Data Rooms', 'Reporting', 'VC Relations'],
    description: 'Manage VC pipeline, data rooms and investor reporting'
  },

  // ============================================
  // AI & AUTOMATION (new-economy roles)
  // ============================================
  {
    id: 'ai-automation-engineer',
    title: 'AI Automation Engineer',
    category: 'ai',
    level: 'mid',
    avgSalary: { min: 80000, max: 180000 },
    commonSkills: ['n8n', 'Zapier', 'Make', 'APIs', 'Python'],
    description: 'Build automated workflows that replace manual ops'
  },
  {
    id: 'ai-agent-developer',
    title: 'AI Agent Developer',
    category: 'ai',
    level: 'senior',
    avgSalary: { min: 110000, max: 240000 },
    commonSkills: ['LangGraph', 'Tool Calling', 'Vector DBs', 'TypeScript', 'Evals'],
    description: 'Ship autonomous agents with tools, memory and guardrails'
  },
  {
    id: 'prompt-engineer',
    title: 'Prompt / Context Engineer',
    category: 'ai',
    level: 'mid',
    avgSalary: { min: 70000, max: 160000 },
    commonSkills: ['Prompting', 'Evals', 'RAG', 'Model Routing'],
    description: 'Design prompts, context pipelines and evaluation suites'
  },
  {
    id: 'llmops-engineer',
    title: 'LLMOps / Inference Engineer',
    category: 'ai',
    level: 'senior',
    avgSalary: { min: 120000, max: 250000 },
    commonSkills: ['vLLM', 'GPU Infra', 'Observability', 'Cost Optimisation'],
    description: 'Run model serving, routing, caching and cost control'
  },
  {
    id: 'ml-engineer',
    title: 'Machine Learning Engineer',
    category: 'ai',
    level: 'senior',
    avgSalary: { min: 120000, max: 260000 },
    commonSkills: ['PyTorch', 'Fine-tuning', 'Embeddings', 'MLOps'],
    description: 'Train, fine-tune and deploy models in production'
  },
  {
    id: 'ai-data-curator',
    title: 'AI Data Curator / Annotator',
    category: 'ai',
    level: 'entry',
    avgSalary: { min: 25000, max: 70000 },
    commonSkills: ['Labeling', 'Data QA', 'Taxonomies', 'RLHF'],
    description: 'Curate, label and QA training and eval datasets'
  },
  {
    id: 'ai-red-teamer',
    title: 'AI Red Teamer / Safety Analyst',
    category: 'ai',
    level: 'mid',
    avgSalary: { min: 80000, max: 190000 },
    commonSkills: ['Adversarial Testing', 'Jailbreaks', 'Policy', 'Evals'],
    description: 'Stress-test models and agents for unsafe behaviour'
  },
  {
    id: 'ai-content-producer',
    title: 'AI Content Producer',
    category: 'ai',
    level: 'mid',
    avgSalary: { min: 45000, max: 120000 },
    commonSkills: ['Generative Video', 'Midjourney', 'Editing', 'Brand Voice'],
    description: 'Produce AI-assisted video, image and copy at scale'
  },
  {
    id: 'no-code-automator',
    title: 'No-Code Builder / Automator',
    category: 'ai',
    level: 'entry',
    avgSalary: { min: 35000, max: 95000 },
    commonSkills: ['Airtable', 'Notion', 'Webflow', 'Zapier', 'Sheets'],
    description: 'Assemble internal tools and automations without code'
  },
  {
    id: 'ai-solutions-consultant',
    title: 'AI Solutions Consultant',
    category: 'ai',
    level: 'senior',
    avgSalary: { min: 90000, max: 200000 },
    commonSkills: ['Discovery', 'Process Mapping', 'Automation ROI', 'Delivery'],
    description: 'Map business processes to AI and automation delivery'
  },

  // ============================================
  // MARKETING & REVENUE (expanded)
  // ============================================
  {
    id: 'smm',
    title: 'Social Media Manager (SMM)',
    category: 'marketing',
    level: 'mid',
    avgSalary: { min: 40000, max: 100000 },
    commonSkills: ['X/Twitter', 'Threads', 'Short-form Video', 'Scheduling'],
    description: 'Own daily social output, engagement and reporting'
  },
  {
    id: 'content-strategist',
    title: 'Content Strategist',
    category: 'marketing',
    level: 'senior',
    avgSalary: { min: 70000, max: 150000 },
    commonSkills: ['Editorial Strategy', 'SEO', 'Narrative', 'Distribution'],
    description: 'Own the editorial engine and narrative distribution'
  },
  {
    id: 'growth-engineer',
    title: 'Growth Engineer',
    category: 'marketing',
    level: 'senior',
    avgSalary: { min: 100000, max: 200000 },
    commonSkills: ['Experimentation', 'Analytics', 'Automation', 'Full-stack'],
    description: 'Build growth loops, funnels and lifecycle automation'
  },
  {
    id: 'revops',
    title: 'RevOps / GTM Automation Lead',
    category: 'marketing',
    level: 'senior',
    avgSalary: { min: 90000, max: 180000 },
    commonSkills: ['CRM', 'Attribution', 'Automation', 'Forecasting'],
    description: 'Wire the revenue stack and automate go-to-market ops'
  },
  {
    id: 'video-editor',
    title: 'Video Editor / Motion Designer',
    category: 'design',
    level: 'mid',
    avgSalary: { min: 40000, max: 110000 },
    commonSkills: ['Premiere', 'After Effects', 'Short-form', 'Sound Design'],
    description: 'Edit launch videos, explainers and short-form clips'
  },
  {
    id: 'bd-lead',
    title: 'Business Development Lead',
    category: 'marketing',
    level: 'senior',
    avgSalary: { min: 80000, max: 200000 },
    commonSkills: ['Pipeline', 'Partnerships', 'Negotiation', 'Ecosystem'],
    description: 'Open partnerships, integrations and revenue channels'
  },
];

// Category metadata
export const JOB_CATEGORIES: Record<JobCategory, {
  label: string;
  description: string;
  icon: string;
}> = {
  engineering: {
    label: 'Engineering',
    description: 'Smart contracts, dApps, infrastructure',
    icon: '💻'
  },
  leadership: {
    label: 'Leadership & Executive',
    description: 'C-level, department heads, strategic roles',
    icon: '👔'
  },
  product: {
    label: 'Product & Project Management',
    description: 'Product managers, project coordinators',
    icon: '📊'
  },
  design: {
    label: 'Design & Creative',
    description: 'UI/UX, branding, NFTs',
    icon: '🎨'
  },
  marketing: {
    label: 'Marketing & Growth',
    description: 'Content, social media, KOL management',
    icon: '📣'
  },
  community: {
    label: 'Community & DevRel',
    description: 'Community managers, moderators, ambassadors',
    icon: '👥'
  },
  operations: {
    label: 'Operations & Admin',
    description: 'Operations, DAO coordination, HR',
    icon: '⚙️'
  },
  research: {
    label: 'Research & Economics',
    description: 'Research, tokenomics, economics',
    icon: '🔬'
  },
  security: {
    label: 'Security & Auditing',
    description: 'Smart contract audits, security engineering',
    icon: '🔒'
  },
  legal: {
    label: 'Legal & Compliance',
    description: 'Legal counsel, compliance',
    icon: '⚖️'
  },
  finance: {
    label: 'Finance & Accounting',
    description: 'CFO, financial analysis, accounting',
    icon: '💰'
  },
  data: {
    label: 'Data & Analytics',
    description: 'Data analysis, ML, on-chain analytics',
    icon: '📈'
  },
  ai: {
    label: 'AI & Automation',
    description: 'Agents, automation, prompt and ML engineering',
    icon: '🤖'
  }
};

// Helper functions
export function getJobTitlesByCategory(category: JobCategory): JobTitle[] {
  return JOB_TITLES.filter(job => job.category === category);
}

export function getJobTitleById(id: string): JobTitle | undefined {
  return JOB_TITLES.find(job => job.id === id);
}

export function searchJobTitles(query: string): JobTitle[] {
  const lowerQuery = query.toLowerCase();
  return JOB_TITLES.filter(job =>
    job.title.toLowerCase().includes(lowerQuery) ||
    job.description.toLowerCase().includes(lowerQuery) ||
    job.commonSkills.some(skill => skill.toLowerCase().includes(lowerQuery))
  );
}

export function getJobTitlesByLevel(level: JobTitle['level']): JobTitle[] {
  return JOB_TITLES.filter(job => job.level === level);
}

export function getSalaryRangeForTitle(titleId: string): string {
  const job = getJobTitleById(titleId);
  if (!job || !job.avgSalary) return 'Competitive';
  return `$${job.avgSalary.min.toLocaleString()} - $${job.avgSalary.max.toLocaleString()}`;
}
