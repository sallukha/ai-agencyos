import type { WorkspaceSettings } from '../types';

const RAW_SETTINGS: WorkspaceSettings = {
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

// Identity fields are filled from the real account after login (see AgencyGate).
export const DEFAULT_SETTINGS: WorkspaceSettings = {
  ...RAW_SETTINGS,
  workspaceName: '',
  agencyWebsite: '',
  userName: '',
  userEmail: '',
  userRole: '',
};
