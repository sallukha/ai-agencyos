import {
  Client,
  AIAgent,
  KnowledgeDocument,
  Workflow,
  ApprovalItem,
  ActivityItem,
  IntegrationItem,
  NotificationItem,
  TeamMember,
  WorkspaceSettings,
  ContentType,
} from '../types';

export const AVATARS = {
  haris: '/src/assets/images/avatar_haris_founder_1796196808158.jpg',
  ananya: '/src/assets/images/avatar_ananya_strategist_1796196807941.jpg',
  rohan: '/src/assets/images/avatar_rohan_manager_1796196812224.jpg',
};

export const INITIAL_CLIENTS: Client[] = [
  {
    id: 'cli-abc-dental',
    name: 'ABC Dental Clinic',
    initials: 'AD',
    accentColor: '#0D9488',
    industry: 'Healthcare',
    website: 'https://abcdentalclinic.in',
    description:
      'Multi-specialty cosmetic and implant dentistry chain across Indiranagar, Koramangala, and Whitefield in Bengaluru.',
    brandVoice: 'Reassuring, clinically credible, warm, and jargon-free',
    targetAudience: 'Urban working professionals and families aged 26–55 in Bengaluru seeking painless dental care',
    activeProjects: 6,
    lastActivity: '14 mins ago',
    status: 'active',
    location: 'Bengaluru, KA',
    monthlyRetainer: '₹1,45,000',
    accountLead: 'Ananya Nair',
  },
  {
    id: 'cli-urban-homes',
    name: 'Urban Homes',
    initials: 'UH',
    accentColor: '#4F46E5',
    industry: 'Real Estate',
    website: 'https://urbanhomes.co.in',
    description:
      'Premium residential developer specializing in sustainable 3BHK and 4BHK apartments along Golf Course Extension Road.',
    brandVoice: 'Aspirational, trustworthy, architectural, and investment-focused',
    targetAudience: 'HNI homebuyers, NRI investors, and senior corporate executives in Delhi NCR',
    activeProjects: 5,
    lastActivity: '42 mins ago',
    status: 'active',
    location: 'Gurugram, HR',
    monthlyRetainer: '₹2,20,000',
    accountLead: 'Rohan Kulkarni',
  },
  {
    id: 'cli-fitzone-gym',
    name: 'FitZone Gym',
    initials: 'FZ',
    accentColor: '#EA580C',
    industry: 'Fitness',
    website: 'https://fitzoneindia.com',
    description:
      'Boutique strength conditioning and functional training studio network with 9 clubs across Mumbai and Navi Mumbai.',
    brandVoice: 'Energetic, science-backed, motivating, and community-first',
    targetAudience: 'Fitness-conscious millennials and Gen Z professionals aged 22–40 in Mumbai',
    activeProjects: 4,
    lastActivity: '2 hours ago',
    status: 'active',
    location: 'Mumbai, MH',
    monthlyRetainer: '₹95,000',
    accountLead: 'Haris Shaikh',
  },
  {
    id: 'cli-stylehub',
    name: 'StyleHub',
    initials: 'SH',
    accentColor: '#DB2777',
    industry: 'E-commerce',
    website: 'https://stylehub.shop',
    description:
      'Fast-growing Indian D2C fashion storefront curating contemporary festive wear, linen staples, and occasion accessories.',
    brandVoice: 'Editorial, crisp, trend-forward, and conversational',
    targetAudience: 'Metro and Tier-1 online shoppers aged 20–38 looking for elevated everyday fashion',
    activeProjects: 7,
    lastActivity: '3 hours ago',
    status: 'active',
    location: 'Jaipur, RJ',
    monthlyRetainer: '₹1,80,000',
    accountLead: 'Ananya Nair',
  },
  {
    id: 'cli-learnpro',
    name: 'LearnPro Academy',
    initials: 'LP',
    accentColor: '#2563EB',
    industry: 'Education',
    website: 'https://learnproacademy.in',
    description:
      'Cohort-based upskilling academy offering live product management, data analytics, and digital marketing bootcamps.',
    brandVoice: 'Authoritative, practical, mentor-like, and outcome-driven',
    targetAudience: 'Final-year college graduates and early-career professionals across India',
    activeProjects: 5,
    lastActivity: '5 hours ago',
    status: 'active',
    location: 'Hyderabad, TS',
    monthlyRetainer: '₹1,30,000',
    accountLead: 'Rohan Kulkarni',
  },
  {
    id: 'cli-freshbite',
    name: 'FreshBite Restaurant',
    initials: 'FB',
    accentColor: '#16A34A',
    industry: 'Food',
    website: 'https://freshbitekitchen.in',
    description:
      'Farm-to-table healthy bowls, artisanal wraps, and quick-commerce cloud kitchen brand operating across Pune.',
    brandVoice: 'Fresh, appetizing, playful, and transparent about ingredients',
    targetAudience: 'IT park professionals, health-focused diners, and Swiggy/Zomato repeat customers',
    activeProjects: 3,
    lastActivity: 'Yesterday',
    status: 'active',
    location: 'Pune, MH',
    monthlyRetainer: '₹85,000',
    accountLead: 'Haris Shaikh',
  },
  {
    id: 'cli-xyz-realty',
    name: 'XYZ Realty',
    initials: 'XR',
    accentColor: '#635BFF',
    industry: 'Real Estate',
    website: 'https://xyzrealty.in',
    description:
      'Commercial leasing and Grade-A office space advisory firm serving enterprise tenants in Mumbai BKC and Lower Parel.',
    brandVoice: 'Analytical, executive, data-backed, and sharp',
    targetAudience: 'CXOs, corporate real estate heads, and institutional investors',
    activeProjects: 4,
    lastActivity: '35 mins ago',
    status: 'active',
    location: 'Mumbai, MH',
    monthlyRetainer: '₹1,90,000',
    accountLead: 'Rohan Kulkarni',
  },
  {
    id: 'cli-medicare-labs',
    name: 'MediCare Diagnostics',
    initials: 'MD',
    accentColor: '#0284C7',
    industry: 'Healthcare',
    website: 'https://medicarediagnostics.in',
    description:
      'At-home preventive pathology and full-body blood testing network operating in 14 Indian cities.',
    brandVoice: 'Clear, empathetic, medically accurate, and approachable',
    targetAudience: 'Preventive healthcare seekers and families booking annual checkups',
    activeProjects: 4,
    lastActivity: 'Yesterday',
    status: 'active',
    location: 'Chennai, TN',
    monthlyRetainer: '₹1,15,000',
    accountLead: 'Ananya Nair',
  },
  {
    id: 'cli-cloudstack',
    name: 'CloudStack Payroll',
    initials: 'CP',
    accentColor: '#7C3AED',
    industry: 'SaaS',
    website: 'https://cloudstackpayroll.io',
    description:
      'Automated GST-compliant payroll, TDS filing, and HR operations SaaS built for Indian SMEs.',
    brandVoice: 'Crisp, modern B2B, founder-friendly, and pragmatic',
    targetAudience: 'HR managers, startup founders, and chartered accountants',
    activeProjects: 3,
    lastActivity: '2 days ago',
    status: 'onboarding',
    location: 'Bengaluru, KA',
    monthlyRetainer: '₹1,65,000',
    accountLead: 'Haris Shaikh',
  },
  {
    id: 'cli-kisan-organics',
    name: 'Kisan Organics',
    initials: 'KO',
    accentColor: '#15803D',
    industry: 'E-commerce',
    website: 'https://kisanorganics.in',
    description:
      'Direct-from-farm A2 ghee, cold-pressed oils, and heirloom spice brand shipping pan-India.',
    brandVoice: 'Grounded, story-rich, honest, and heritage-led',
    targetAudience: 'Health-conscious households in Tier-1 and metro cities',
    activeProjects: 2,
    lastActivity: '2 days ago',
    status: 'active',
    location: 'Ahmedabad, GJ',
    monthlyRetainer: '₹75,000',
    accountLead: 'Ananya Nair',
  },
  {
    id: 'cli-finbridge',
    name: 'FinBridge Advisory',
    initials: 'FA',
    accentColor: '#0F766E',
    industry: 'Finance',
    website: 'https://finbridgewealth.in',
    description:
      'SEBI-registered fee-only wealth advisory helping salaried tech leaders plan tax-efficient portfolios.',
    brandVoice: 'Composed, transparent, educational, and compliance-conscious',
    targetAudience: 'Tech managers, ESOP holders, and NRI professionals',
    activeProjects: 2,
    lastActivity: '4 days ago',
    status: 'onboarding',
    location: 'Bengaluru, KA',
    monthlyRetainer: '₹1,40,000',
    accountLead: 'Rohan Kulkarni',
  },
  {
    id: 'cli-velvet-brew',
    name: 'Velvet Brew Coffee',
    initials: 'VB',
    accentColor: '#92400E',
    industry: 'Food',
    website: 'https://velvetbrew.in',
    description:
      'Single-estate Chikmagalur specialty coffee roaster with subscription drip bags and café lounges.',
    brandVoice: 'Craft-obsessed, sensory, warm, and unpretentious',
    targetAudience: 'Home brewers and specialty coffee enthusiasts across urban India',
    activeProjects: 1,
    lastActivity: '6 days ago',
    status: 'paused',
    location: 'Kochi, KL',
    monthlyRetainer: '₹65,000',
    accountLead: 'Haris Shaikh',
  },
];

export const INITIAL_AGENTS: AIAgent[] = [
  {
    id: 'agt-seo-research',
    name: 'SEO Research Agent',
    description:
      'Clusters high-intent Indian search queries, audits on-page gaps, and builds monthly keyword roadmaps.',
    category: 'SEO',
    status: 'active',
    executions: 84,
    lastExecuted: '12 mins ago',
    model: 'AgencyOS Pro 2.5',
    clientId: 'cli-abc-dental',
    instructions:
      "Analyze the client's website and prepare an SEO content strategy with keyword opportunities and recommended blog topics.",
    avgDuration: '38s',
    successRate: 98.8,
    iconKey: 'search',
  },
  {
    id: 'agt-content-writer',
    name: 'Content Writer Agent',
    description:
      'Drafts long-form SEO articles, landing pages, and brand-aligned copy grounded in uploaded client docs.',
    category: 'Content',
    status: 'active',
    executions: 112,
    lastExecuted: '24 mins ago',
    model: 'AgencyOS Pro 2.5',
    clientId: 'all',
    instructions:
      'Use the client Knowledge Base to maintain brand voice, cite real service offerings, structure with H2/H3 headings, and optimize for target keywords.',
    avgDuration: '44s',
    successRate: 97.4,
    iconKey: 'pen',
  },
  {
    id: 'agt-competitor-analysis',
    name: 'Competitor Analysis Agent',
    description:
      'Tracks competitor ad messaging, SERP rankings, backlink velocity, and positioning shifts weekly.',
    category: 'Research',
    status: 'active',
    executions: 49,
    lastExecuted: '35 mins ago',
    model: 'AgencyOS Reasoning',
    clientId: 'cli-xyz-realty',
    instructions:
      'Compare top 5 regional competitors across organic keywords, landing page offers, pricing signals, and content cadence. Output an actionable gap summary.',
    avgDuration: '1m 12s',
    successRate: 96.2,
    iconKey: 'radar',
  },
  {
    id: 'agt-social-media',
    name: 'Social Media Agent',
    description:
      'Converts blog articles and offers into LinkedIn carousels, Instagram Reels hooks, and WhatsApp broadcasts.',
    category: 'Social Media',
    status: 'active',
    executions: 93,
    lastExecuted: '1 hour ago',
    model: 'AgencyOS Fast',
    clientId: 'cli-stylehub',
    instructions:
      'Repurpose approved campaign assets into platform-native captions with concise hooks, culturally relevant Indian references, and clear calls to action.',
    avgDuration: '19s',
    successRate: 99.1,
    iconKey: 'share',
  },
  {
    id: 'agt-marketing-reporting',
    name: 'Marketing Reporting Agent',
    description:
      'Synthesizes GA4 traffic, Meta Ads ROAS, and keyword movements into executive client summaries.',
    category: 'Reporting',
    status: 'active',
    executions: 37,
    lastExecuted: '3 hours ago',
    model: 'AgencyOS Reasoning',
    clientId: 'cli-urban-homes',
    instructions:
      'Compile monthly organic and paid performance highlights, explain MoM variances clearly, and recommend next-month budget priorities.',
    avgDuration: '52s',
    successRate: 99.4,
    iconKey: 'chart',
  },
  {
    id: 'agt-lead-research',
    name: 'Lead Research Agent',
    description:
      'Enriches B2B agency prospects with website tech stacks, SEO scorecards, and tailored outreach angles.',
    category: 'Lead Gen',
    status: 'paused',
    executions: 29,
    lastExecuted: '2 days ago',
    model: 'AgencyOS Fast',
    clientId: 'cli-cloudstack',
    instructions:
      'Audit prospect websites for traffic leaks, missing schema markup, and ad library activity to generate concise outreach talking points.',
    avgDuration: '31s',
    successRate: 94.5,
    iconKey: 'users',
  },
  {
    id: 'agt-ad-copy',
    name: 'Performance Ad Copy Agent',
    description:
      'Generates high-CTR Google Search RSA headlines and Meta primary text variations for A/B sprints.',
    category: 'Content',
    status: 'active',
    executions: 64,
    lastExecuted: '4 hours ago',
    model: 'AgencyOS Fast',
    clientId: 'cli-learnpro',
    instructions:
      'Write 15 Google Responsive Search Ad headlines under 30 characters and 4 descriptions under 90 characters aligned with landing page value propositions.',
    avgDuration: '21s',
    successRate: 98.2,
    iconKey: 'megaphone',
  },
  {
    id: 'agt-local-gmb',
    name: 'Local SEO & GMB Agent',
    description:
      'Drafts Google Business Profile updates, location pages, and empathetic patient/customer review replies.',
    category: 'SEO',
    status: 'active',
    executions: 58,
    lastExecuted: '5 hours ago',
    model: 'AgencyOS Fast',
    clientId: 'cli-abc-dental',
    instructions:
      'Create hyper-local Google Business posts and keyword-safe review responses tailored to each clinic neighborhood in Bengaluru and Pune.',
    avgDuration: '16s',
    successRate: 99.6,
    iconKey: 'map',
  },
  {
    id: 'agt-brief-architect',
    name: 'Content Brief Architect',
    description:
      'Builds writer-ready SEO briefs with search intent, outline hierarchy, internal link targets, and FAQs.',
    category: 'SEO',
    status: 'active',
    executions: 46,
    lastExecuted: 'Yesterday',
    model: 'AgencyOS Pro 2.5',
    clientId: 'cli-fitzone-gym',
    instructions:
      'Inspect top ranking articles for the target keyword and produce a structured brief covering semantic terms, word count targets, and unique differentiators.',
    avgDuration: '34s',
    successRate: 98.0,
    iconKey: 'search',
  },
];

export const INITIAL_DOCUMENTS: KnowledgeDocument[] = [
  {
    id: 'doc-abc-services',
    name: 'ABC Dental Services.pdf',
    clientId: 'cli-abc-dental',
    type: 'PDF',
    size: '2.4 MB',
    uploadDate: 'Nov 28, 2026',
    status: 'indexed',
    chunks: 48,
    lastUpdated: 'Nov 28, 2026 · 11:20 AM',
    category: 'Service Catalog',
    extractedPreview:
      'ABC Dental Clinic offers painless single-sitting root canals, Invisalign clear aligners, Swiss Straumann dental implants, laser teeth whitening, and pediatric dentistry across Indiranagar, Koramangala, and Whitefield. All clinics feature CBCT 3D scanning and Class-B autoclave sterilization protocols. Consultation fee: ₹500 with complimentary digital X-ray for first-time patients.',
  },
  {
    id: 'doc-brand-guidelines',
    name: 'Brand Guidelines.pdf',
    clientId: 'cli-stylehub',
    type: 'PDF',
    size: '4.1 MB',
    uploadDate: 'Nov 25, 2026',
    status: 'indexed',
    chunks: 62,
    lastUpdated: 'Nov 26, 2026 · 04:15 PM',
    category: 'Brand Book',
    extractedPreview:
      'StyleHub Voice & Tone Pillars: Crisp, modern editorial prose without hyperbole. Avoid discount-heavy language like "cheap" or "loot deal". Highlight fabric craftsmanship (breathable Chanderi silk, 100% European flax linen, hand-block Jaipur prints), effortless styling versatility, and 48-hour express metro delivery.',
  },
  {
    id: 'doc-seo-strategy',
    name: 'SEO Strategy.docx',
    clientId: 'cli-urban-homes',
    type: 'DOCX',
    size: '1.1 MB',
    uploadDate: 'Nov 24, 2026',
    status: 'indexed',
    chunks: 34,
    lastUpdated: 'Nov 24, 2026 · 02:40 PM',
    category: 'SEO Roadmap',
    extractedPreview:
      'Q4–Q1 Organic Growth Focus for Urban Homes: Capture high-intent commercial queries around "luxury 3BHK Golf Course Extension Road", "RERA approved flats Gurugram", and "NRI property investment NCR". Priority pillar clusters include RERA verification checklists, home loan stamp duty calculators, and Dwarka Expressway appreciation analyses.',
  },
  {
    id: 'doc-product-catalog',
    name: 'Product Catalog.pdf',
    clientId: 'cli-freshbite',
    type: 'PDF',
    size: '3.6 MB',
    uploadDate: 'Nov 22, 2026',
    status: 'indexed',
    chunks: 55,
    lastUpdated: 'Nov 23, 2026 · 09:05 AM',
    category: 'Menu & SKUs',
    extractedPreview:
      'FreshBite Signature Bowls: Peri-Peri Paneer Protein Bowl (42g protein, 510 kcal, ₹289), Smoked Tandoori Chicken Quinoa Bowl (48g protein, 540 kcal, ₹329), Mediterranean Falafel Hummus Wrap (380 kcal, ₹229). Zero refined sugar, cold-pressed olive oil dressings, sourced daily from Sahyadri farms.',
  },
  {
    id: 'doc-company-faqs',
    name: 'Company FAQs.pdf',
    clientId: 'cli-learnpro',
    type: 'PDF',
    size: '890 KB',
    uploadDate: 'Nov 20, 2026',
    status: 'indexed',
    chunks: 27,
    lastUpdated: 'Nov 21, 2026 · 06:30 PM',
    category: 'Customer Support',
    extractedPreview:
      'Frequently Asked Questions — LearnPro Academy: Live weekend classes run Saturday and Sunday (10 AM–1 PM IST) with lifetime recording access. Career support includes 1:1 portfolio reviews, mock hiring manager interviews, and referrals to 180+ hiring partners. Zero-cost EMI options available from ₹4,999/month.',
  },
  {
    id: 'doc-fitzone-pricing',
    name: 'FitZone Membership & PT Guide.docx',
    clientId: 'cli-fitzone-gym',
    type: 'DOCX',
    size: '1.4 MB',
    uploadDate: 'Dec 01, 2026',
    status: 'processing',
    chunks: 18,
    lastUpdated: 'Dec 01, 2026 · 10:12 AM',
    category: 'Sales Enablement',
    extractedPreview:
      'Extracting sections: Club tiers (All-Access Mumbai ₹3,499/mo, Studio Pro ₹4,999/mo), certified strength coaches, InBody 770 composition scans, and corporate wellness packages for BKC and Lower Parel offices...',
  },
  {
    id: 'doc-xyz-market-report',
    name: 'Mumbai Commercial Leasing Q3 Data.csv',
    clientId: 'cli-xyz-realty',
    type: 'CSV',
    size: '640 KB',
    uploadDate: 'Nov 19, 2026',
    status: 'indexed',
    chunks: 41,
    lastUpdated: 'Nov 19, 2026 · 03:50 PM',
    category: 'Market Research',
    extractedPreview:
      'Structured rent benchmarks across BKC (₹310–₹365/sq ft), Lower Parel (₹220–₹260/sq ft), Andheri East (₹145–₹180/sq ft), and Goregaon Commerz zone. Vacancy rates dropped 180 bps YoY driven by GCC expansions.',
  },
];

export const INITIAL_WORKFLOWS: Workflow[] = [
  {
    id: 'wf-weekly-seo',
    name: 'Weekly SEO Research',
    description:
      'Crawls client pages, inspects SERP competitors, identifies rising keywords, and queues an SEO report for approval.',
    status: 'active',
    schedule: 'Every Monday · 09:00 IST',
    lastRun: 'Yesterday · 09:00 AM',
    nextRun: 'Dec 07, 2026 · 09:00 AM',
    executions: 34,
    clientId: 'cli-abc-dental',
    steps: [
      { id: 'st-1', title: 'Start Trigger', type: 'trigger', description: 'Scheduled weekly run every Monday at 09:00 IST', agentOrTool: 'Cron Scheduler' },
      { id: 'st-2', title: 'Select Client', type: 'client', description: 'Load ABC Dental Clinic domain and Knowledge Base context', agentOrTool: 'Client Workspace' },
      { id: 'st-3', title: 'Research Website', type: 'ai', description: 'Audit ranking pages, crawl metadata, and discover traffic drops', agentOrTool: 'SEO Research Agent' },
      { id: 'st-4', title: 'Analyze Competitors', type: 'ai', description: 'Compare top 5 Bengaluru dental clinics for keyword gaps', agentOrTool: 'Competitor Analysis Agent' },
      { id: 'st-5', title: 'Generate SEO Report', type: 'ai', description: 'Compile keyword cluster roadmap and blog topic priorities', agentOrTool: 'Content Brief Architect' },
      { id: 'st-6', title: 'Human Approval', type: 'approval', description: 'Route deliverable to Ananya Nair in Approvals queue', agentOrTool: 'Approval Gate' },
      { id: 'st-7', title: 'Complete', type: 'output', description: 'Publish approved summary to Slack and Google Drive', agentOrTool: 'Slack + Drive' },
    ],
  },
  {
    id: 'wf-competitor-monitoring',
    name: 'Competitor Monitoring',
    description:
      'Monitors rival real estate landing pages, meta ads messaging, and organic ranking changes across NCR & Mumbai.',
    status: 'active',
    schedule: 'Every Wednesday · 10:30 IST',
    lastRun: '4 days ago',
    nextRun: 'Dec 02, 2026 · 10:30 AM',
    executions: 28,
    clientId: 'cli-xyz-realty',
    steps: [
      { id: 'cm-1', title: 'Start Trigger', type: 'trigger', description: 'Bi-weekly market intelligence check', agentOrTool: 'Schedule Trigger' },
      { id: 'cm-2', title: 'Select Client', type: 'client', description: 'Pull XYZ Realty competitor watchlist and regional benchmarks', agentOrTool: 'Client Workspace' },
      { id: 'cm-3', title: 'Analyze Competitors', type: 'ai', description: 'Scan rival offers, pricing signals, and new blog content', agentOrTool: 'Competitor Analysis Agent' },
      { id: 'cm-4', title: 'Generate Digest', type: 'ai', description: 'Summarize threats and immediate counter-campaign hooks', agentOrTool: 'Marketing Reporting Agent' },
      { id: 'cm-5', title: 'Complete', type: 'output', description: 'Send executive digest to client account manager', agentOrTool: 'Gmail + Slack' },
    ],
  },
  {
    id: 'wf-monthly-content-plan',
    name: 'Monthly Content Planning',
    description:
      'Builds a 30-day editorial calendar with SEO briefs, Instagram Reels concepts, and LinkedIn posts per client.',
    status: 'active',
    schedule: '1st of every month · 08:00 IST',
    lastRun: 'Today · 08:00 AM',
    nextRun: 'Jan 01, 2027 · 08:00 AM',
    executions: 14,
    clientId: 'cli-stylehub',
    steps: [
      { id: 'mc-1', title: 'Start Trigger', type: 'trigger', description: 'Monthly editorial cycle kickoff', agentOrTool: 'Monthly Trigger' },
      { id: 'mc-2', title: 'Select Client', type: 'client', description: 'Load StyleHub Brand Guidelines and seasonal collection calendar', agentOrTool: 'Client Workspace' },
      { id: 'mc-3', title: 'Discover Seasonal Trends', type: 'ai', description: 'Identify high-demand festive & wedding fashion queries', agentOrTool: 'SEO Research Agent' },
      { id: 'mc-4', title: 'Draft Content Calendar', type: 'ai', description: 'Create 12 blog briefs and 20 social hooks', agentOrTool: 'Social Media Agent' },
      { id: 'mc-5', title: 'Human Approval', type: 'approval', description: 'Strategist sign-off before client review', agentOrTool: 'Approval Gate' },
      { id: 'mc-6', title: 'Complete', type: 'output', description: 'Export approved calendar to Google Sheets', agentOrTool: 'Google Sheets' },
    ],
  },
  {
    id: 'wf-blog-creation',
    name: 'Blog Content Creation',
    description:
      'Turns approved SEO content briefs into brand-grounded, publication-ready articles with meta tags and WordPress draft sync.',
    status: 'active',
    schedule: 'On Demand / Brief Approved',
    lastRun: '2 hours ago',
    nextRun: 'Event-triggered',
    executions: 67,
    clientId: 'cli-learnpro',
    steps: [
      { id: 'bc-1', title: 'Start Trigger', type: 'trigger', description: 'Triggered when a Content Brief is approved', agentOrTool: 'Event Webhook' },
      { id: 'bc-2', title: 'Select Client', type: 'client', description: 'Attach LearnPro Academy FAQs and tone guidelines', agentOrTool: 'Knowledge Base' },
      { id: 'bc-3', title: 'Write Long-Form Article', type: 'ai', description: 'Draft 1,400-word SEO article with structured H2/H3 outline', agentOrTool: 'Content Writer Agent' },
      { id: 'bc-4', title: 'Optimize Meta & Schema', type: 'ai', description: 'Generate SEO title, meta description, and FAQ schema', agentOrTool: 'SEO Research Agent' },
      { id: 'bc-5', title: 'Human Approval', type: 'approval', description: 'Send to Approvals queue for client sign-off', agentOrTool: 'Approval Gate' },
      { id: 'bc-6', title: 'Complete', type: 'output', description: 'Save draft directly into WordPress CMS', agentOrTool: 'WordPress' },
    ],
  },
  {
    id: 'wf-marketing-report',
    name: 'Marketing Performance Report',
    description:
      'Aggregates GA4 traffic, lead conversions, and SEO rank gains into a clean monthly narrative deck.',
    status: 'paused',
    schedule: 'Last Friday of Month · 17:00 IST',
    lastRun: 'Nov 27, 2026',
    nextRun: 'Paused',
    executions: 19,
    clientId: 'cli-urban-homes',
    steps: [
      { id: 'mr-1', title: 'Start Trigger', type: 'trigger', description: 'End-of-month reporting schedule', agentOrTool: 'Cron Scheduler' },
      { id: 'mr-2', title: 'Select Client', type: 'client', description: 'Connect Urban Homes GA4 and campaign sheets', agentOrTool: 'Google Analytics' },
      { id: 'mr-3', title: 'Analyze KPI Trends', type: 'ai', description: 'Evaluate CPL, organic sessions, and qualified site visits', agentOrTool: 'Marketing Reporting Agent' },
      { id: 'mr-4', title: 'Human Approval', type: 'approval', description: 'Account director review before client email dispatch', agentOrTool: 'Approval Gate' },
      { id: 'mr-5', title: 'Complete', type: 'output', description: 'Deliver PDF executive report via Gmail & WhatsApp', agentOrTool: 'Gmail + WhatsApp' },
    ],
  },
];

export const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'apr-1',
    title: 'Complete Guide to Painless Root Canal Treatment in Bengaluru (2026)',
    clientId: 'cli-abc-dental',
    contentType: 'SEO Blog',
    submittedDate: 'Dec 01, 2026 · 09:45 AM',
    submittedBy: 'Ananya Nair',
    submittedByAvatar: AVATARS.ananya,
    status: 'pending',
    seoTitle: 'Painless Root Canal Treatment in Bengaluru | Cost & Recovery | ABC Dental',
    seoDescription:
      'Discover how modern single-sitting painless root canal treatment works at ABC Dental Clinic in Indiranagar & Koramangala. Transparent pricing and recovery guide.',
    content: `# Complete Guide to Painless Root Canal Treatment in Bengaluru

If a persistent toothache or sensitivity to hot chai has been interrupting your workday, delaying dental care often turns a simple fix into an emergency. Modern single-sitting root canal therapy at ABC Dental Clinic uses rotary endodontics and CBCT 3D imaging to resolve infection comfortably in under 60 minutes.

## Why Modern Root Canals Feel Nothing Like the Old Myth
Thanks to computer-assisted local anesthesia and ultrasonic irrigation, over 94% of our Bengaluru patients describe the procedure as no more uncomfortable than a routine filling.

## Step-by-Step Procedure at ABC Dental Clinic
1. Digital CBCT 3D diagnosis to map root canals accurately.
2. Pain-free localized numbing and isolation.
3. Microscopic cleaning and biocompatible sealing in a single visit.
4. Custom zirconia crown placement for long-term bite strength.

## Cost of Root Canal Treatment in Bengaluru
Standard root canal treatment ranges from ₹4,500 to ₹8,500 depending on tooth complexity, with transparent crown packages shared upfront during your ₹500 consultation.`,
    feedback: '',
    versions: [
      { version: 'v1.2', date: 'Dec 01, 2026 · 09:45 AM', author: 'Ananya Nair', note: 'Added pricing transparency section & Indiranagar/Koramangala mentions.' },
      { version: 'v1.0', date: 'Nov 30, 2026 · 06:15 PM', author: 'Content Writer Agent', note: 'Initial AI draft generated from ABC Dental Services.pdf.' },
    ],
  },
  {
    id: 'apr-2',
    title: 'Golf Course Extension Road vs Dwarka Expressway: 2026 Investment Comparison',
    clientId: 'cli-urban-homes',
    contentType: 'SEO Blog',
    submittedDate: 'Dec 01, 2026 · 08:20 AM',
    submittedBy: 'Rohan Kulkarni',
    submittedByAvatar: AVATARS.rohan,
    status: 'pending',
    seoTitle: 'Golf Course Extension vs Dwarka Expressway: Where to Invest in 2026',
    seoDescription:
      'Data-backed comparison of appreciation, rental yields, RERA supply, and social infrastructure across Gurugram’s top two luxury residential corridors.',
    content: `# Golf Course Extension Road vs Dwarka Expressway: 2026 Investment Comparison

For discerning homebuyers and NRI investors evaluating luxury 3BHK and 4BHK residences in Gurugram, two micro-markets dominate every shortlist: Golf Course Extension Road (GCER) and Dwarka Expressway.

## Established Social Infrastructure vs Upcoming Appreciation
Golf Course Extension Road already anchors top IB schools, Grade-A business hubs, and flagship hospitality destinations—driving stable 4.2% gross rental yields and immediate livability.

## Connectivity Catalysts Driving 2026 Demand
With the operational Dwarka Expressway link reducing IGI Airport transit to 20 minutes, both corridors have recorded 18–22% capital appreciation over the past 18 months.

## What RERA-Conscious Buyers Should Verify
Before locking an allotment, verify carpet-to-super-area ratios, IGBC Gold green building certification, and developer delivery track records.`,
    feedback: '',
    versions: [
      { version: 'v1.1', date: 'Dec 01, 2026 · 08:20 AM', author: 'Rohan Kulkarni', note: 'Updated rental yield numbers from Q3 Gurugram market brief.' },
      { version: 'v1.0', date: 'Nov 30, 2026 · 04:05 PM', author: 'Content Writer Agent', note: 'Generated from SEO Strategy.docx.' },
    ],
  },
  {
    id: 'apr-3',
    title: 'Winter Festive Linen Drop — Instagram Carousel & Launch Captions',
    clientId: 'cli-stylehub',
    contentType: 'Social Media Caption',
    submittedDate: 'Nov 30, 2026 · 05:10 PM',
    submittedBy: 'Ananya Nair',
    submittedByAvatar: AVATARS.ananya,
    status: 'pending',
    content: `Slide 1 Hook: Breathable luxury for December weddings that run past midnight.
Slide 2: 100% European flax linen tailored for effortless drape—zero stiffness, all movement.
Slide 3: Hand-finished pearl buttons & artisanal Jaipur block-printed lining.
Slide 4 CTA: Explore the Winter Linen Edit at stylehub.shop — 48-hour express delivery across Mumbai, Delhi, Bengaluru & Hyderabad.

Caption:
Festive dressing shouldn't feel heavy. Meet our Winter Linen Edit—crafted in breathable natural weaves designed to move seamlessly from daytime mehendi sunlit lawns to evening cocktail dinners. Tap the link in bio to preview all 9 silhouettes.`,
    feedback: '',
    versions: [
      { version: 'v1.0', date: 'Nov 30, 2026 · 05:10 PM', author: 'Social Media Agent', note: 'Generated in accordance with StyleHub Brand Guidelines.pdf.' },
    ],
  },
  {
    id: 'apr-4',
    title: 'High-Protein Office Lunch Bowls — Swiggy & Website Product Descriptions',
    clientId: 'cli-freshbite',
    contentType: 'Product Description',
    submittedDate: 'Nov 29, 2026 · 03:30 PM',
    submittedBy: 'Haris Shaikh',
    submittedByAvatar: AVATARS.haris,
    status: 'approved',
    content: `Peri-Peri Paneer Protein Bowl (42g Protein | 510 kcal)
Char-grilled malai paneer tossed in our house-roasted smoky peri-peri glaze, layered over herbed brown basmati rice, crunchy pickled red cabbage, roasted sweet corn, and cooling mint Greek yogurt dressing. Zero refined sugar, crafted fresh in Pune every morning.

Smoked Tandoori Chicken Quinoa Bowl (48g Protein | 540 kcal)
Tender antibiotic-free chicken breast marinated overnight in Kashmiri chili and hung curd, served on fluffy tri-color quinoa with sautéed broccoli, spiced chickpeas, and cold-pressed olive oil dressing.`,
    feedback: 'Approved by FreshBite founder! Love the macro clarity and Pune freshness callout.',
    versions: [
      { version: 'v1.1', date: 'Nov 29, 2026 · 04:40 PM', author: 'Haris Shaikh', note: 'Client signed off—ready for Swiggy & website update.' },
      { version: 'v1.0', date: 'Nov 29, 2026 · 03:30 PM', author: 'Content Writer Agent', note: 'Drafted from Product Catalog.pdf.' },
    ],
  },
  {
    id: 'apr-5',
    title: 'Data Analytics Bootcamp Landing Page Hero & Curriculum Copy',
    clientId: 'cli-learnpro',
    contentType: 'Website Copy',
    submittedDate: 'Nov 28, 2026 · 01:15 PM',
    submittedBy: 'Rohan Kulkarni',
    submittedByAvatar: AVATARS.rohan,
    status: 'changes_requested',
    content: `Headline: Transition Into High-Growth Data Analytics Roles in 16 Weeks
Subheadline: Master SQL, Power BI, Python, and real Indian fintech & e-commerce case studies through live weekend mentorship—built for working professionals.

Key Proof Points:
- Live Saturday & Sunday cohorts with senior analysts from Flipkart, Razorpay, and Swiggy.
- 6 portfolio-ready capstone projects reviewed 1:1.
- Dedicated career prep with 180+ hiring partners and zero-cost EMI starting ₹4,999/mo.`,
    feedback:
      'Please remove specific third-party company names unless legal clears mentor disclosures; replace with "leading Indian fintech and e-commerce product teams".',
    versions: [
      { version: 'v1.1', date: 'Nov 28, 2026 · 05:00 PM', author: 'Client Reviewer', note: 'Requested compliance revision on mentor company names.' },
      { version: 'v1.0', date: 'Nov 28, 2026 · 01:15 PM', author: 'Content Writer Agent', note: 'Drafted from Company FAQs.pdf.' },
    ],
  },
  {
    id: 'apr-6',
    title: 'Strength Training for Busy Mumbai Professionals — SEO Content Brief',
    clientId: 'cli-fitzone-gym',
    contentType: 'Content Brief',
    submittedDate: 'Nov 27, 2026 · 11:00 AM',
    submittedBy: 'Ananya Nair',
    submittedByAvatar: AVATARS.ananya,
    status: 'approved',
    content: `Primary Keyword: strength training gym Mumbai (1,900 monthly searches)
Secondary Keywords: personal trainer Bandra, 45-minute workout plan for office workers, FitZone Gym Mumbai
Target Word Count: 1,500 words
Search Intent: Commercial investigation + local discovery
Recommended Outline:
- H2: Why 45-Minute Compound Strength Sessions Beat 90-Minute Cardio
- H2: Weekly 3-Day Split Designed for Long Commutes
- H2: What to Look for in a Certified Strength Studio in Mumbai
- H2: Book a Complimentary InBody Scan at FitZone Bandra or Powai`,
    feedback: 'Looks sharp. Proceed to full blog generation.',
    versions: [
      { version: 'v1.0', date: 'Nov 27, 2026 · 11:00 AM', author: 'Content Brief Architect', note: 'Auto-compiled brief approved by Haris.' },
    ],
  },
];

export const INITIAL_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act-1',
    title: 'SEO blog generated for ABC Dental Clinic',
    description: 'Content Writer Agent drafted "Complete Guide to Painless Root Canal Treatment in Bengaluru" (1,480 words).',
    clientId: 'cli-abc-dental',
    timestamp: '14 mins ago',
    category: 'content',
  },
  {
    id: 'act-2',
    title: 'Competitor research completed for XYZ Realty',
    description: 'Competitor Analysis Agent benchmarked 5 BKC & Lower Parel commercial leasing portals.',
    clientId: 'cli-xyz-realty',
    timestamp: '35 mins ago',
    category: 'research',
  },
  {
    id: 'act-3',
    title: 'New document added to knowledge base',
    description: 'FitZone Membership & PT Guide.docx uploaded and queued for semantic chunking.',
    clientId: 'cli-fitzone-gym',
    timestamp: '1 hour ago',
    category: 'knowledge',
  },
  {
    id: 'act-4',
    title: 'Content approved by a client',
    description: 'FreshBite Restaurant approved "High-Protein Office Lunch Bowls" descriptions for Swiggy & web.',
    clientId: 'cli-freshbite',
    timestamp: '2 hours ago',
    category: 'approval',
  },
  {
    id: 'act-5',
    title: 'Monthly Content Planning workflow executed',
    description: 'Generated 30-day December festive calendar and social captions for StyleHub.',
    clientId: 'cli-stylehub',
    timestamp: '3 hours ago',
    category: 'workflow',
  },
  {
    id: 'act-6',
    title: 'SEO Research Agent updated keyword clusters',
    description: 'Discovered 24 low-difficulty RERA & Gurugram luxury housing keywords for Urban Homes.',
    clientId: 'cli-urban-homes',
    timestamp: '5 hours ago',
    category: 'agent',
  },
];

export const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'int-gdrive',
    name: 'Google Drive',
    category: 'Storage & Knowledge',
    description: 'Auto-sync client folders, brand books, and PDFs directly into your client Knowledge Bases.',
    connected: true,
    lastSynced: 'Synced 8 mins ago',
    accountLabel: 'ops@scalewave.in',
    iconKey: 'drive',
  },
  {
    id: 'int-gmail',
    name: 'Gmail',
    category: 'Client Communication',
    description: 'Send content approval links, monthly marketing summaries, and status alerts from your agency domain.',
    connected: true,
    lastSynced: 'Synced 22 mins ago',
    accountLabel: 'haris@scalewave.in',
    iconKey: 'gmail',
  },
  {
    id: 'int-wordpress',
    name: 'WordPress',
    category: 'CMS Publishing',
    description: 'Push approved SEO blogs, meta titles, and schema tags straight to client WordPress drafts.',
    connected: true,
    lastSynced: 'Synced 1 hour ago',
    accountLabel: '4 client sites linked',
    iconKey: 'wordpress',
  },
  {
    id: 'int-gsheets',
    name: 'Google Sheets',
    category: 'Editorial & Tracking',
    description: 'Export keyword roadmaps, monthly content calendars, and campaign KPI trackers automatically.',
    connected: true,
    lastSynced: 'Synced 35 mins ago',
    accountLabel: 'Agency Master Trackers',
    iconKey: 'sheets',
  },
  {
    id: 'int-slack',
    name: 'Slack',
    category: 'Team Collaboration',
    description: 'Receive instant workflow completion notifications and approval requests inside client channels.',
    connected: false,
    iconKey: 'slack',
  },
  {
    id: 'int-whatsapp',
    name: 'WhatsApp',
    category: 'Client Approvals',
    description: 'Share one-tap content approval digests and weekly KPI snapshots with Indian founders on WhatsApp.',
    connected: false,
    iconKey: 'whatsapp',
  },
  {
    id: 'int-ga4',
    name: 'Google Analytics',
    category: 'Attribution & Reporting',
    description: 'Pull organic traffic, landing page engagement, and conversion data into Marketing Reporting Agent.',
    connected: true,
    lastSynced: 'Synced 15 mins ago',
    accountLabel: '9 GA4 properties connected',
    iconKey: 'analytics',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'not-1',
    title: 'Approval pending for ABC Dental Clinic',
    description: 'Painless Root Canal Treatment SEO blog is ready for final review.',
    time: '14 mins ago',
    read: false,
    route: '/approvals',
  },
  {
    id: 'not-2',
    title: 'Competitor report ready for XYZ Realty',
    description: 'Competitor Analysis Agent finished scanning 5 BKC leasing rivals.',
    time: '35 mins ago',
    read: false,
    route: '/agents',
  },
  {
    id: 'not-3',
    title: 'Knowledge Base indexing started',
    description: 'FitZone Membership & PT Guide.docx is being chunked for RAG context.',
    time: '1 hour ago',
    read: false,
    route: '/knowledge-base',
  },
  {
    id: 'not-4',
    title: 'Changes requested by LearnPro Academy',
    description: 'Compliance note added on Data Analytics Bootcamp landing copy.',
    time: 'Yesterday',
    read: true,
    route: '/approvals',
  },
];

export const INITIAL_TEAM: TeamMember[] = [
  {
    id: 'tm-1',
    name: 'Haris Shaikh',
    email: 'haris@scalewave.in',
    role: 'Agency Owner',
    status: 'Active',
    avatar: AVATARS.haris,
    lastActive: 'Online now',
  },
  {
    id: 'tm-2',
    name: 'Ananya Nair',
    email: 'ananya@scalewave.in',
    role: 'SEO Lead',
    status: 'Active',
    avatar: AVATARS.ananya,
    lastActive: '8 mins ago',
  },
  {
    id: 'tm-3',
    name: 'Rohan Kulkarni',
    email: 'rohan@scalewave.in',
    role: 'Account Manager',
    status: 'Active',
    avatar: AVATARS.rohan,
    lastActive: '21 mins ago',
  },
  {
    id: 'tm-4',
    name: 'Meera Iyer',
    email: 'meera@scalewave.in',
    role: 'Content Strategist',
    status: 'Active',
    lastActive: '1 hour ago',
  },
  {
    id: 'tm-5',
    name: 'Vikram Deshmukh',
    email: 'vikram@scalewave.in',
    role: 'Analyst',
    status: 'Invited',
    lastActive: 'Invite sent Nov 29',
  },
];

export const INITIAL_SETTINGS: WorkspaceSettings = {
  workspaceName: 'ScaleWave Digital',
  agencyWebsite: 'https://scalewavedigital.in',
  timezone: 'Asia/Kolkata (IST, UTC+5:30)',
  currency: 'INR (₹)',
  defaultModel: 'AgencyOS Pro 2.5',
  creativity: 65,
  autoCitation: true,
  emailAlerts: true,
  approvalAlerts: true,
  weeklyDigest: true,
  slackAlerts: false,
  twoFactorEnabled: true,
  userName: 'Haris Shaikh',
  userRole: 'Founder & Managing Director',
  userEmail: 'haris@scalewave.in',
  planName: 'Agency Scale',
};

export const AI_ACTIVITY_7D = [
  { day: 'Wed', tasks: 28, approved: 24, hoursSaved: 4.8 },
  { day: 'Thu', tasks: 36, approved: 31, hoursSaved: 6.1 },
  { day: 'Fri', tasks: 42, approved: 37, hoursSaved: 7.4 },
  { day: 'Sat', tasks: 21, approved: 19, hoursSaved: 3.6 },
  { day: 'Sun', tasks: 18, approved: 16, hoursSaved: 3.1 },
  { day: 'Mon', tasks: 49, approved: 44, hoursSaved: 8.2 },
  { day: 'Tue', tasks: 54, approved: 48, hoursSaved: 8.8 },
];

export const ANALYTICS_DATASETS: Record<
  '7d' | '30d' | '90d',
  {
    totalTasks: number;
    successful: number;
    failed: number;
    creditsUsed: number;
    timeSavedHours: number;
    usageOverTime: Array<{ label: string; tasks: number; credits: number; success: number; failed: number }>;
    byCategory: Array<{ category: string; tasks: number; color: string }>;
    clientActivity: Array<{ client: string; tasks: number; approvals: number }>;
  }
> = {
  '7d': {
    totalTasks: 248,
    successful: 241,
    failed: 7,
    creditsUsed: 18420,
    timeSavedHours: 42,
    usageOverTime: [
      { label: 'Nov 25', tasks: 28, credits: 2100, success: 27, failed: 1 },
      { label: 'Nov 26', tasks: 36, credits: 2680, success: 35, failed: 1 },
      { label: 'Nov 27', tasks: 42, credits: 3120, success: 40, failed: 2 },
      { label: 'Nov 28', tasks: 21, credits: 1640, success: 21, failed: 0 },
      { label: 'Nov 29', tasks: 18, credits: 1410, success: 18, failed: 0 },
      { label: 'Nov 30', tasks: 49, credits: 3590, success: 48, failed: 1 },
      { label: 'Dec 01', tasks: 54, credits: 3880, success: 52, failed: 2 },
    ],
    byCategory: [
      { category: 'SEO Blogs & Briefs', tasks: 86, color: '#635BFF' },
      { category: 'Competitor Research', tasks: 49, color: '#14B8A6' },
      { category: 'Social Captions', tasks: 58, color: '#3B82F6' },
      { category: 'Client Reports', tasks: 31, color: '#F59E0B' },
      { category: 'Ad & Web Copy', tasks: 24, color: '#EC4899' },
    ],
    clientActivity: [
      { client: 'ABC Dental', tasks: 48, approvals: 14 },
      { client: 'StyleHub', tasks: 44, approvals: 16 },
      { client: 'Urban Homes', tasks: 39, approvals: 11 },
      { client: 'LearnPro', tasks: 34, approvals: 9 },
      { client: 'XYZ Realty', tasks: 29, approvals: 8 },
      { client: 'FitZone Gym', tasks: 24, approvals: 7 },
    ],
  },
  '30d': {
    totalTasks: 984,
    successful: 958,
    failed: 26,
    creditsUsed: 74200,
    timeSavedHours: 168,
    usageOverTime: [
      { label: 'Week 1', tasks: 212, credits: 15800, success: 205, failed: 7 },
      { label: 'Week 2', tasks: 246, credits: 18500, success: 240, failed: 6 },
      { label: 'Week 3', tasks: 278, credits: 21480, success: 272, failed: 6 },
      { label: 'Week 4', tasks: 248, credits: 18420, success: 241, failed: 7 },
    ],
    byCategory: [
      { category: 'SEO Blogs & Briefs', tasks: 342, color: '#635BFF' },
      { category: 'Competitor Research', tasks: 184, color: '#14B8A6' },
      { category: 'Social Captions', tasks: 229, color: '#3B82F6' },
      { category: 'Client Reports', tasks: 128, color: '#F59E0B' },
      { category: 'Ad & Web Copy', tasks: 101, color: '#EC4899' },
    ],
    clientActivity: [
      { client: 'ABC Dental', tasks: 186, approvals: 52 },
      { client: 'StyleHub', tasks: 174, approvals: 61 },
      { client: 'Urban Homes', tasks: 152, approvals: 41 },
      { client: 'LearnPro', tasks: 138, approvals: 36 },
      { client: 'XYZ Realty', tasks: 118, approvals: 29 },
      { client: 'FitZone Gym', tasks: 94, approvals: 24 },
    ],
  },
  '90d': {
    totalTasks: 2840,
    successful: 2768,
    failed: 72,
    creditsUsed: 218500,
    timeSavedHours: 492,
    usageOverTime: [
      { label: 'Sep 2026', tasks: 840, credits: 64800, success: 816, failed: 24 },
      { label: 'Oct 2026', tasks: 1016, credits: 79500, success: 994, failed: 22 },
      { label: 'Nov 2026', tasks: 984, credits: 74200, success: 958, failed: 26 },
    ],
    byCategory: [
      { category: 'SEO Blogs & Briefs', tasks: 980, color: '#635BFF' },
      { category: 'Competitor Research', tasks: 540, color: '#14B8A6' },
      { category: 'Social Captions', tasks: 670, color: '#3B82F6' },
      { category: 'Client Reports', tasks: 365, color: '#F59E0B' },
      { category: 'Ad & Web Copy', tasks: 285, color: '#EC4899' },
    ],
    clientActivity: [
      { client: 'ABC Dental', tasks: 530, approvals: 148 },
      { client: 'StyleHub', tasks: 495, approvals: 169 },
      { client: 'Urban Homes', tasks: 440, approvals: 122 },
      { client: 'LearnPro', tasks: 402, approvals: 108 },
      { client: 'XYZ Realty', tasks: 356, approvals: 91 },
      { client: 'FitZone Gym', tasks: 298, approvals: 79 },
    ],
  },
};

export function generateSimulatedContent(params: {
  client: Client;
  contentType: ContentType;
  topic: string;
  audience: string;
  language: string;
  brandVoice: string;
  length: string;
  instructions: string;
}): { title: string; seoTitle: string; seoDescription: string; body: string } {
  const { client, contentType, topic, audience, brandVoice, length, instructions } = params;
  const cleanTopic = topic.trim() || `Growth & Customer Guide for ${client.name}`;
  const noteSuffix = instructions.trim()
    ? `\n\n> Editorial Note Applied: ${instructions.trim()}`
    : '';

  switch (contentType) {
    case 'SEO Blog':
      return {
        title: `${cleanTopic}: A Practical Guide by ${client.name}`,
        seoTitle: `${cleanTopic} | ${client.name} (${client.location.split(',')[0]})`,
        seoDescription: `Explore actionable insights on ${cleanTopic.toLowerCase()} from ${client.name}. Tailored for ${audience.slice(0, 85)}.`,
        body: `# ${cleanTopic}: A Practical Guide for Modern Decision-Makers

Choosing the right partner in the ${client.industry.toLowerCase()} space can feel overwhelming—especially when every provider promises quick results. At ${client.name}, we work closely with ${audience} across ${client.location} to deliver measurable outcomes without unnecessary friction.

## Why ${cleanTopic} Matters Right Now
Customer expectations in India have shifted dramatically over the last two years. Buyers now compare transparent pricing, verified reviews, and expert credentials online long before making their first call. Understanding the fundamentals of ${cleanTopic.toLowerCase()} helps you avoid costly mistakes and choose solutions built for long-term value.

## Key Factors to Evaluate Before Getting Started
1. **Verified Track Record & Local Expertise**: Prioritize teams with proven experience in ${client.location} and clear documentation of their process.
2. **Transparent Pricing & Timelines**: Ask for an itemized breakdown upfront so there are no hidden surcharges mid-way.
3. **Personalized Consultation**: A one-size-fits-all template rarely delivers consistent outcomes for ${audience}.

## How ${client.name} Approaches ${cleanTopic}
Grounded in our brand philosophy (${brandVoice}), our specialists combine industry-leading standards with proactive communication at every milestone. Whether you are evaluating options for the first time or upgrading from an outdated provider, our onboarding process gives you complete clarity from day one.

## Frequently Asked Questions

### How quickly can I expect results?
Most clients notice clear progress within the first 2 to 4 weeks once initial discovery and customization are completed.

### How do I book a consultation with ${client.name}?
Visit ${client.website} or connect with our ${client.location} team directly to schedule a personalized walkthrough tailored to your goals.

## Ready to Take the Next Step?
Explore how ${client.name} simplifies ${cleanTopic.toLowerCase()} for ${audience}. Book your consultation today and receive a tailored roadmap.${noteSuffix}`,
      };

    case 'Blog Outline':
      return {
        title: `SEO Blog Outline: ${cleanTopic}`,
        seoTitle: `${cleanTopic} — Comprehensive Outline | ${client.name}`,
        seoDescription: `Structured H1–H3 content outline for ${cleanTopic} targeting ${audience}.`,
        body: `# Content Outline: ${cleanTopic}

**Target Client:** ${client.name} (${client.industry})
**Primary Audience:** ${audience}
**Recommended Length:** ${length}
**Brand Voice:** ${brandVoice}

## H1: ${cleanTopic} — Everything You Need to Know in 2026

### Introduction (120–150 words)
- Open with a relatable pain point faced by ${audience}.
- Introduce ${client.name}'s perspective and what readers will take away.

## H2: The Core Problem Most Buyers Overlook
- Key market shift in ${client.location} and urban India.
- 3 common myths debunked with plain-language explanations.

## H2: Step-by-Step Evaluation Checklist
- H3: Quality & compliance standards to verify
- H3: Cost benchmarks and hidden fee red flags
- H3: Timeline expectations from consultation to completion

## H2: Why ${client.name} Stands Out
- Reference Knowledge Base differentiators and proof points.
- Short real-world scenario demonstrating customer outcome.

## H2: Frequently Asked Questions (Schema Ready)
- 4 high-intent People-Also-Ask questions targeting featured snippets.

## H2: Conclusion & Call to Action
- Clear primary CTA linking to ${client.website}.${noteSuffix}`,
      };

    case 'Meta Title & Description':
      return {
        title: `SEO Metadata Variations: ${cleanTopic}`,
        seoTitle: `${cleanTopic} | Trusted ${client.industry} Experts — ${client.name}`,
        seoDescription: `Looking for ${cleanTopic.toLowerCase()}? ${client.name} serves ${client.location} with transparent pricing and expert care. Book your consultation today.`,
        body: `# Meta Title & Description Options for ${client.name}

## Option 1 — High-Intent Commercial (Recommended)
- **Meta Title (58 chars):** ${cleanTopic.slice(0, 32)} | ${client.name} ${client.location.split(',')[0]}
- **Meta Description (154 chars):** Discover reliable ${cleanTopic.toLowerCase()} with ${client.name}. Transparent pricing, verified experts, and seamless support for ${audience.slice(0, 48)}.

## Option 2 — Benefit & Trust Led
- **Meta Title (55 chars):** Best ${cleanTopic.slice(0, 30)} — ${client.name}
- **Meta Description (149 chars):** Upgrade your experience with ${client.name}. Explore our proven approach to ${cleanTopic.toLowerCase()} and schedule a quick consultation online today.

## Option 3 — Local Discovery & Action
- **Meta Title (52 chars):** ${cleanTopic.slice(0, 30)} Near You | ${client.name}
- **Meta Description (151 chars):** Serving ${client.location} with modern ${client.industry.toLowerCase()} excellence. Read our ${cleanTopic.toLowerCase()} guide and get started with ${client.name}.${noteSuffix}`,
      };

    case 'Social Media Caption':
      return {
        title: `Multi-Platform Social Captions: ${cleanTopic}`,
        seoTitle: `Social Campaign Pack — ${cleanTopic}`,
        seoDescription: `LinkedIn, Instagram, and WhatsApp broadcast copy for ${client.name}.`,
        body: `# Social Media Campaign Pack — ${client.name}

## Instagram Carousel / Reel Caption
Most people overcomplicate ${cleanTopic.toLowerCase()}. Here is the simpler way we approach it at ${client.name}:

1. Start with clarity—know what actually drives value.
2. Skip the guesswork with transparent guidance tailored to you.
3. Focus on long-term quality over quick shortcuts.

Save this post for your next decision and tap the link in bio to connect with our ${client.location} team.

#${client.name.replace(/\s+/g, '')} #${client.industry.replace(/\s+/g, '')}India #SmartChoices

---

## LinkedIn Thought Leadership Post
Over the past quarter working with ${audience}, one pattern kept repeating around ${cleanTopic.toLowerCase()}:

Customers don't want louder marketing claims—they want clear answers before they commit.

At ${client.name}, we rebuilt our customer onboarding to focus on radical transparency, predictable timelines, and measurable outcomes. The result? Faster trust and higher repeat referrals.

What is one question you wish more ${client.industry.toLowerCase()} brands answered upfront?

---

## WhatsApp Client Broadcast
Hi! Sharing our fresh guide on ${cleanTopic} from ${client.name}. If you've been exploring options in ${client.location}, this 3-minute breakdown covers pricing, timelines, and key checks. Reply "GUIDE" and we'll send your personalized slot link.${noteSuffix}`,
      };

    case 'Website Copy':
      return {
        title: `Landing Page Copy: ${cleanTopic}`,
        seoTitle: `${cleanTopic} — ${client.name}`,
        seoDescription: `Conversion-focused landing page copy for ${client.name}.`,
        body: `# Landing Page Wireframe Copy — ${client.name}

## Hero Section
- **Headline:** Smarter ${cleanTopic}, Built Around Your Goals.
- **Subheadline:** ${client.name} helps ${audience} experience transparent, reliable ${client.industry.toLowerCase()} solutions in ${client.location}—without hidden surprises.
- **Primary CTA:** Book Your Consultation
- **Secondary CTA:** View Pricing & Process

## Value Pillars (3-Column Grid)
1. **Transparent From Day One** — Clear scope, upfront pricing, and zero last-minute add-ons.
2. **Domain Specialists** — Experienced professionals who understand the exact nuances of ${cleanTopic.toLowerCase()}.
3. **Consistent Outcomes** — Proven methodology refined across hundreds of satisfied customers in ${client.location}.

## How It Works
- **Step 1: Discovery Call** — Share your goals and current requirements in 15 minutes.
- **Step 2: Tailored Plan** — Receive a customized roadmap and transparent quote.
- **Step 3: Seamless Execution** — Dedicated support with milestone check-ins until completion.

## Closing CTA Band
Ready to experience the ${client.name} difference? Schedule your slot at ${client.website}.${noteSuffix}`,
      };

    case 'Product Description':
      return {
        title: `Product / Service Description: ${cleanTopic}`,
        seoTitle: `${cleanTopic} | ${client.name}`,
        seoDescription: `High-converting product and service showcase copy for ${client.name}.`,
        body: `# ${cleanTopic} — Signature Offering by ${client.name}

## Short Catalog Summary (For Listing Cards)
Thoughtfully designed for ${audience}, our ${cleanTopic.toLowerCase()} offering combines dependable quality, transparent value, and attentive service across ${client.location}.

## Full Product / Service Description
Elevate your everyday experience with ${client.name}'s flagship ${cleanTopic.toLowerCase()}. Crafted with a focus on real-world reliability and ${brandVoice.toLowerCase()} communication, every detail is structured to save you time and deliver lasting satisfaction.

### What’s Included
- Comprehensive initial assessment tailored to your preferences
- High-grade materials and benchmarked service protocols
- Dedicated post-delivery guidance from our ${client.location} specialists
- Flexible scheduling and transparent billing with zero hidden charges

### Ideal For
${audience} who value consistent craftsmanship and clear expectations.${noteSuffix}`,
      };

    case 'Content Brief':
    default:
      return {
        title: `Writer Content Brief: ${cleanTopic}`,
        seoTitle: `Content Brief — ${cleanTopic} | ${client.name}`,
        seoDescription: `SEO content brief with search intent, semantic terms, and competitor angles for ${client.name}.`,
        body: `# SEO Content Brief — ${cleanTopic}

- **Client:** ${client.name} (${client.website})
- **Target Audience:** ${audience}
- **Target Word Count:** ${length}
- **Search Intent:** Commercial Investigation + Informational Trust
- **Tone of Voice:** ${brandVoice}

## Semantic Keywords to Include Naturally
- ${cleanTopic.toLowerCase()}
- best ${client.industry.toLowerCase()} in ${client.location.split(',')[0]}
- ${cleanTopic.toLowerCase()} cost in India
- ${client.name} reviews & consultation

## Strategic Angle & Differentiation
Most ranking competitors publish generic international advice that ignores Indian pricing expectations, local regulations, and neighborhood accessibility in ${client.location}. Ground this piece with concrete regional context and direct citations from ${client.name}'s Knowledge Base.

## Internal Links & Conversion Hook
- Link to core service page on ${client.website}
- Place a soft mid-article consultation callout after the pricing/checklist section
- End with an actionable FAQ block ready for JSON-LD FAQ schema.${noteSuffix}`,
      };
  }
}
