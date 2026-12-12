export type ClientStatus = 'active' | 'onboarding' | 'paused';

export type ClientIndustry =
  | 'Healthcare'
  | 'Real Estate'
  | 'Fitness'
  | 'E-commerce'
  | 'Education'
  | 'Food'
  | 'SaaS'
  | 'Finance';

export interface Client {
  id: string;
  name: string;
  initials: string;
  accentColor: string;
  industry: ClientIndustry;
  website: string;
  description: string;
  brandVoice: string;
  targetAudience: string;
  activeProjects: number;
  lastActivity: string;
  status: ClientStatus;
  location: string;
  monthlyRetainer: string;
  accountLead: string;
}

export type AgentStatus = 'active' | 'paused';

export type AgentCategory =
  | 'SEO'
  | 'Content'
  | 'Research'
  | 'Social Media'
  | 'Reporting'
  | 'Lead Gen';

export interface AIAgent {
  id: string;
  name: string;
  description: string;
  category: AgentCategory;
  status: AgentStatus;
  executions: number;
  lastExecuted: string;
  model: string;
  clientId: string; // 'all' or specific client id
  instructions: string;
  avgDuration: string;
  successRate: number;
  iconKey: 'search' | 'pen' | 'radar' | 'share' | 'chart' | 'users' | 'megaphone' | 'map';
}

export type DocumentStatus = 'uploaded' | 'indexed' | 'processing' | 'failed';
export type DocumentType = 'PDF' | 'DOCX' | 'TXT' | 'CSV';

export interface KnowledgeDocument {
  id: string;
  name: string;
  clientId: string;
  type: DocumentType;
  size: string;
  uploadDate: string;
  status: DocumentStatus;
  chunks: number;
  lastUpdated: string;
  extractedPreview: string;
  category: string;
  errorMessage?: string;
}

export type ContentType =
  | 'SEO Blog'
  | 'Blog Outline'
  | 'Meta Title & Description'
  | 'Social Media Caption'
  | 'Website Copy'
  | 'Product Description'
  | 'Content Brief';

export interface GeneratedContentItem {
  id: string;
  clientId: string;
  contentType: ContentType;
  title: string;
  seoTitle: string;
  seoDescription: string;
  targetKeyword: string;
  body: string;
  wordCount: number;
  language: string;
  brandVoice: string;
  updatedAt: string;
  status: 'draft' | 'in_review' | 'approved' | 'rejected';
  sources?: Array<{ fileName: string; chunkIndex: number; score: number; excerpt: string }>;

  factCheck?: { status: 'CLEAN' | 'NEEDS_REVIEW'; issues: Array<{ claim: string; problem: string; severity: 'HIGH' | 'MEDIUM' | 'LOW' }>; checkedAt: string } | null;
}

export interface WorkflowStep {
  id: string;
  title: string;
  type: 'trigger' | 'client' | 'ai' | 'approval' | 'output';
  description: string;
  agentOrTool?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'paused';
  schedule: string;
  lastRun: string;
  nextRun: string;
  executions: number;
  clientId: string;
  steps: WorkflowStep[];
}

export type ApprovalStatus = 'pending' | 'approved' | 'changes_requested' | 'rejected' | 'cancelled';

export interface ApprovalVersion {
  version: string;
  date: string;
  author: string;
  note: string;
}

export interface ApprovalItem {
  id: string;
  title: string;
  clientId: string;
  contentType: ContentType;
  submittedDate: string;
  submittedBy: string;
  submittedByAvatar?: string;
  status: ApprovalStatus;
  content: string;
  seoTitle?: string;
  seoDescription?: string;
  feedback: string;
  versions: ApprovalVersion[];
  draftId?: string;
  submittedByUserId?: string;
  decidedByName?: string;
  selfApproved?: boolean;
  factCheck?: { status: 'CLEAN' | 'NEEDS_REVIEW'; issues: Array<{ claim: string; problem: string; severity: 'HIGH' | 'MEDIUM' | 'LOW' }>; checkedAt: string } | null;
}

export interface ActivityItem {
  id: string;
  title: string;
  description: string;
  clientId?: string;
  timestamp: string;
  category: 'content' | 'research' | 'knowledge' | 'approval' | 'agent' | 'workflow';
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
  lastSynced?: string;
  accountLabel?: string;
  iconKey: 'drive' | 'gmail' | 'wordpress' | 'sheets' | 'slack' | 'whatsapp' | 'analytics';
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  route: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: 'Agency Owner' | 'SEO Lead' | 'Content Strategist' | 'Account Manager' | 'Analyst';
  status: 'Active' | 'Invited';
  avatar?: string;
  lastActive: string;
}

export interface WorkspaceSettings {
  workspaceName: string;
  agencyWebsite: string;
  timezone: string;
  currency: string;
  defaultModel: string;
  creativity: number;
  autoCitation: boolean;
  emailAlerts: boolean;
  approvalAlerts: boolean;
  weeklyDigest: boolean;
  slackAlerts: boolean;
  twoFactorEnabled: boolean;
  userName: string;
  userRole: string;
  userEmail: string;
  planName: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'warning' | 'error';
}
