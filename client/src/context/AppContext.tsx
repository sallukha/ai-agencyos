import React, { createContext, useContext, useMemo, useCallback, useState } from 'react';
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
  GeneratedContentItem,
  ApprovalStatus,
} from '../types';
import {
  INITIAL_AGENTS,
  INITIAL_DOCUMENTS,
  INITIAL_WORKFLOWS,
  INITIAL_APPROVALS,
  INITIAL_ACTIVITIES,
  INITIAL_INTEGRATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TEAM,
  INITIAL_SETTINGS,
} from '../data/mockData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { generateId } from '../utils/helpers';
import { archiveClientApi, createClientApi, fetchClients, updateClientStatusApi } from '../utils/clientsApi';

interface AppContextValue {
  clients: Client[];
  agents: AIAgent[];
  documents: KnowledgeDocument[];
  workflows: Workflow[];
  approvals: ApprovalItem[];
  activities: ActivityItem[];
  integrations: IntegrationItem[];
  notifications: NotificationItem[];
  teamMembers: TeamMember[];
  settings: WorkspaceSettings;
  drafts: GeneratedContentItem[];
  tasksCompleted: number;
  timeSavedHours: number;

  getClientById: (id: string) => Client | undefined;
  loadClients: () => Promise<void>;
  addClient: (payload: Parameters<typeof createClientApi>[0]) => Promise<Client>;
  updateClientStatus: (id: string, status: Client['status']) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;

  addAgent: (payload: Omit<AIAgent, 'id' | 'executions' | 'lastExecuted' | 'avgDuration' | 'successRate'>) => AIAgent;
  toggleAgentStatus: (id: string) => void;
  runAgent: (id: string, targetClientId?: string) => void;
  deleteAgent: (id: string) => void;

  addDocument: (payload: Omit<KnowledgeDocument, 'id' | 'uploadDate' | 'lastUpdated' | 'chunks' | 'status'>) => KnowledgeDocument;
  deleteDocument: (id: string) => void;

  saveDraft: (draft: Omit<GeneratedContentItem, 'id' | 'updatedAt'> & { id?: string }) => GeneratedContentItem;
  submitContentForApproval: (payload: {
    title: string;
    clientId: string;
    contentType: ApprovalItem['contentType'];
    content: string;
    seoTitle?: string;
    seoDescription?: string;
  }) => ApprovalItem;

  addWorkflow: (workflow: Omit<Workflow, 'id' | 'executions' | 'lastRun' | 'nextRun'>) => Workflow;
  updateWorkflow: (workflow: Workflow) => void;
  toggleWorkflowStatus: (id: string) => void;
  runWorkflow: (id: string) => void;
  deleteWorkflow: (id: string) => void;

  updateApprovalStatus: (id: string, status: ApprovalStatus, feedback: string) => void;
  toggleIntegration: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addTeamMember: (payload: { name: string; email: string; role: TeamMember['role'] }) => void;
  removeTeamMember: (id: string) => void;
  updateSettings: (partial: Partial<WorkspaceSettings>) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [agents, setAgents] = useLocalStorage<AIAgent[]>('agencyos_agents_v1', INITIAL_AGENTS);
  const [documents, setDocuments] = useLocalStorage<KnowledgeDocument[]>('agencyos_docs_v1', INITIAL_DOCUMENTS);
  const [workflows, setWorkflows] = useLocalStorage<Workflow[]>('agencyos_workflows_v1', INITIAL_WORKFLOWS);
  const [approvals, setApprovals] = useLocalStorage<ApprovalItem[]>('agencyos_approvals_v1', INITIAL_APPROVALS);
  const [activities, setActivities] = useLocalStorage<ActivityItem[]>('agencyos_activities_v1', INITIAL_ACTIVITIES);
  const [integrations, setIntegrations] = useLocalStorage<IntegrationItem[]>('agencyos_integrations_v1', INITIAL_INTEGRATIONS);
  const [notifications, setNotifications] = useLocalStorage<NotificationItem[]>('agencyos_notifications_v1', INITIAL_NOTIFICATIONS);
  const [teamMembers, setTeamMembers] = useLocalStorage<TeamMember[]>('agencyos_team_v1', INITIAL_TEAM);
  const [settings, setSettings] = useLocalStorage<WorkspaceSettings>('agencyos_settings_v1', INITIAL_SETTINGS);
  const [drafts, setDrafts] = useLocalStorage<GeneratedContentItem[]>('agencyos_drafts_v1', []);
  const [tasksCompleted, setTasksCompleted] = useLocalStorage<number>('agencyos_tasks_completed_v1', 248);
  const [timeSavedHours, setTimeSavedHours] = useLocalStorage<number>('agencyos_time_saved_v1', 42);

  const pushActivity = useCallback(
    (entry: Omit<ActivityItem, 'id' | 'timestamp'>) => {
      setActivities((prev) => [
        { ...entry, id: generateId('act'), timestamp: 'Just now' },
        ...prev.slice(0, 24),
      ]);
    },
    [setActivities]
  );

  const getClientById = useCallback(
    (id: string) => clients.find((c) => c.id === id),
    [clients]
  );

  const loadClients = useCallback(async () => {
    setClients(await fetchClients());
  }, []);

  const addClient: AppContextValue['addClient'] = useCallback(
    async (payload) => {
      const created = await createClientApi(payload);
      setClients((prev) => [created, ...prev]);
      pushActivity({
        title: `New client onboarded: ${created.name}`,
        description: `Workspace created under ${created.industry} with brand voice profile configured.`,
        clientId: created.id,
        category: 'agent',
      });
      return created;
    },
    [pushActivity]
  );

  const updateClientStatus = useCallback(
    async (id: string, status: Client['status']) => {
      await updateClientStatusApi(id, status);
      setClients((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
    },
    []
  );

  const deleteClient = useCallback(
    async (id: string) => {
      await archiveClientApi(id);
      setClients((prev) => prev.filter((c) => c.id !== id));
    },
    []
  );

  const addAgent: AppContextValue['addAgent'] = useCallback(
    (payload) => {
      const newAgent: AIAgent = {
        ...payload,
        id: generateId('agt'),
        executions: 0,
        lastExecuted: 'Not run yet',
        avgDuration: '28s',
        successRate: 100,
      };
      setAgents((prev) => [newAgent, ...prev]);
      pushActivity({
        title: `Created AI Agent: ${newAgent.name}`,
        description: `Configured ${newAgent.category} assistant running on ${newAgent.model}.`,
        clientId: newAgent.clientId === 'all' ? undefined : newAgent.clientId,
        category: 'agent',
      });
      return newAgent;
    },
    [pushActivity, setAgents]
  );

  const toggleAgentStatus = useCallback(
    (id: string) => {
      setAgents((prev) =>
        prev.map((a) =>
          a.id === id ? { ...a, status: a.status === 'active' ? 'paused' : 'active' } : a
        )
      );
    },
    [setAgents]
  );

  const runAgent = useCallback(
    (id: string, targetClientId?: string) => {
      const agent = agents.find((a) => a.id === id);
      if (!agent) return;
      const resolvedClientId = targetClientId || (agent.clientId !== 'all' ? agent.clientId : clients[0]?.id);
      const client = clients.find((c) => c.id === resolvedClientId);

      setAgents((prev) =>
        prev.map((a) =>
          a.id === id
            ? { ...a, executions: a.executions + 1, lastExecuted: 'Just now', status: 'active' }
            : a
        )
      );
      setTasksCompleted((prev) => prev + 1);
      setTimeSavedHours((prev) => Number((prev + 0.5).toFixed(1)));
      pushActivity({
        title: `${agent.name} completed run${client ? ` for ${client.name}` : ''}`,
        description: `Generated fresh ${agent.category.toLowerCase()} deliverables using Knowledge Base context.`,
        clientId: client?.id,
        category: agent.category === 'Research' ? 'research' : 'agent',
      });
    },
    [agents, clients, pushActivity, setAgents, setTasksCompleted, setTimeSavedHours]
  );

  const deleteAgent = useCallback(
    (id: string) => {
      setAgents((prev) => prev.filter((a) => a.id !== id));
    },
    [setAgents]
  );

  const addDocument: AppContextValue['addDocument'] = useCallback(
    (payload) => {
      const today = 'Dec 02, 2026';
      const newDoc: KnowledgeDocument = {
        ...payload,
        id: generateId('doc'),
        uploadDate: today,
        lastUpdated: `${today} · Just now`,
        chunks: Math.max(12, Math.floor(payload.extractedPreview.length / 18)),
        status: 'indexed',
      };
      setDocuments((prev) => [newDoc, ...prev]);
      const client = clients.find((c) => c.id === payload.clientId);
      pushActivity({
        title: 'New document added to knowledge base',
        description: `${newDoc.name} indexed (${newDoc.chunks} chunks)${client ? ` for ${client.name}` : ''}.`,
        clientId: payload.clientId,
        category: 'knowledge',
      });
      return newDoc;
    },
    [clients, pushActivity, setDocuments]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    },
    [setDocuments]
  );

  const saveDraft: AppContextValue['saveDraft'] = useCallback(
    (draft) => {
      const nowLabel = 'Dec 02, 2026 · Just now';
      if (draft.id) {
        const updated: GeneratedContentItem = { ...draft, id: draft.id, updatedAt: nowLabel };
        setDrafts((prev) => {
          const exists = prev.some((d) => d.id === draft.id);
          return exists ? prev.map((d) => (d.id === draft.id ? updated : d)) : [updated, ...prev];
        });
        return updated;
      }
      const created: GeneratedContentItem = {
        ...draft,
        id: generateId('drf'),
        updatedAt: nowLabel,
      };
      setDrafts((prev) => [created, ...prev]);
      setTasksCompleted((prev) => prev + 1);
      setTimeSavedHours((prev) => Number((prev + 0.5).toFixed(1)));
      const client = clients.find((c) => c.id === created.clientId);
      pushActivity({
        title: `${created.contentType} drafted${client ? ` for ${client.name}` : ''}`,
        description: `"${created.title}" saved in Content Studio (${created.wordCount} words).`,
        clientId: created.clientId,
        category: 'content',
      });
      return created;
    },
    [clients, pushActivity, setDrafts, setTasksCompleted, setTimeSavedHours]
  );

  const submitContentForApproval: AppContextValue['submitContentForApproval'] = useCallback(
    (payload) => {
      const item: ApprovalItem = {
        id: generateId('apr'),
        title: payload.title,
        clientId: payload.clientId,
        contentType: payload.contentType,
        submittedDate: 'Dec 02, 2026 · Just now',
        submittedBy: settings.userName,
        status: 'pending',
        content: payload.content,
        seoTitle: payload.seoTitle,
        seoDescription: payload.seoDescription,
        feedback: '',
        versions: [
          {
            version: 'v1.0',
            date: 'Dec 02, 2026 · Just now',
            author: settings.userName,
            note: 'Submitted from AI Content Studio for client review.',
          },
        ],
      };
      setApprovals((prev) => [item, ...prev]);
      setTasksCompleted((prev) => prev + 1);
      const client = clients.find((c) => c.id === payload.clientId);
      pushActivity({
        title: `Submitted ${payload.contentType} for approval`,
        description: `"${payload.title}" queued for ${client?.name ?? 'client'} review.`,
        clientId: payload.clientId,
        category: 'approval',
      });
      setNotifications((prev) => [
        {
          id: generateId('not'),
          title: `New item awaiting approval`,
          description: `${payload.title} (${client?.name ?? 'Client'})`,
          time: 'Just now',
          read: false,
          route: '/approvals',
        },
        ...prev,
      ]);
      return item;
    },
    [clients, pushActivity, setApprovals, setNotifications, setTasksCompleted, settings.userName]
  );

  const addWorkflow: AppContextValue['addWorkflow'] = useCallback(
    (payload) => {
      const wf: Workflow = {
        ...payload,
        id: generateId('wf'),
        executions: 0,
        lastRun: 'Never run',
        nextRun: payload.status === 'active' ? payload.schedule : 'Paused',
      };
      setWorkflows((prev) => [wf, ...prev]);
      pushActivity({
        title: `Created workflow: ${wf.name}`,
        description: `Automation configured with ${wf.steps.length} connected steps.`,
        clientId: wf.clientId,
        category: 'workflow',
      });
      return wf;
    },
    [pushActivity, setWorkflows]
  );

  const updateWorkflow = useCallback(
    (workflow: Workflow) => {
      setWorkflows((prev) => prev.map((w) => (w.id === workflow.id ? workflow : w)));
    },
    [setWorkflows]
  );

  const toggleWorkflowStatus = useCallback(
    (id: string) => {
      setWorkflows((prev) =>
        prev.map((w) =>
          w.id === id
            ? {
                ...w,
                status: w.status === 'active' ? 'paused' : 'active',
                nextRun: w.status === 'active' ? 'Paused' : w.schedule,
              }
            : w
        )
      );
    },
    [setWorkflows]
  );

  const runWorkflow = useCallback(
    (id: string) => {
      const wf = workflows.find((w) => w.id === id);
      if (!wf) return;
      setWorkflows((prev) =>
        prev.map((w) =>
          w.id === id ? { ...w, executions: w.executions + 1, lastRun: 'Just now' } : w
        )
      );
      setTasksCompleted((prev) => prev + wf.steps.length);
      setTimeSavedHours((prev) => Number((prev + 1.2).toFixed(1)));
      pushActivity({
        title: `Workflow executed: ${wf.name}`,
        description: `Completed all ${wf.steps.length} steps successfully.`,
        clientId: wf.clientId,
        category: 'workflow',
      });
    },
    [pushActivity, setTasksCompleted, setTimeSavedHours, setWorkflows, workflows]
  );

  const deleteWorkflow = useCallback(
    (id: string) => {
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
    },
    [setWorkflows]
  );

  const updateApprovalStatus = useCallback(
    (id: string, status: ApprovalStatus, feedback: string) => {
      const target = approvals.find((a) => a.id === id);
      setApprovals((prev) =>
        prev.map((a) => {
          if (a.id !== id) return a;
          const nextVerNum = a.versions.length + 1;
          return {
            ...a,
            status,
            feedback,
            versions: [
              {
                version: `v1.${nextVerNum}`,
                date: 'Dec 02, 2026 · Just now',
                author: settings.userName,
                note:
                  status === 'approved'
                    ? feedback || 'Approved for publishing.'
                    : feedback || 'Requested editorial revisions.',
              },
              ...a.versions,
            ],
          };
        })
      );
      if (target) {
        const client = clients.find((c) => c.id === target.clientId);
        pushActivity({
          title:
            status === 'approved'
              ? `Content approved${client ? ` for ${client.name}` : ''}`
              : `Changes requested on "${target.title}"`,
          description: feedback || `"${target.title}" moved to ${status.replace('_', ' ')}.`,
          clientId: target.clientId,
          category: 'approval',
        });
      }
    },
    [approvals, clients, pushActivity, setApprovals, settings.userName]
  );

  const toggleIntegration = useCallback(
    (id: string) => {
      setIntegrations((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextConnected = !item.connected;
          return {
            ...item,
            connected: nextConnected,
            lastSynced: nextConnected ? 'Connected just now' : undefined,
            accountLabel: nextConnected ? item.accountLabel || 'ScaleWave Digital Workspace' : undefined,
          };
        })
      );
    },
    [setIntegrations]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    },
    [setNotifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, [setNotifications]);

  const addTeamMember = useCallback(
    (payload: { name: string; email: string; role: TeamMember['role'] }) => {
      const member: TeamMember = {
        id: generateId('tm'),
        name: payload.name,
        email: payload.email,
        role: payload.role,
        status: 'Invited',
        lastActive: 'Invite sent just now',
      };
      setTeamMembers((prev) => [...prev, member]);
    },
    [setTeamMembers]
  );

  const removeTeamMember = useCallback(
    (id: string) => {
      setTeamMembers((prev) => prev.filter((m) => m.id !== id));
    },
    [setTeamMembers]
  );

  const updateSettings = useCallback(
    (partial: Partial<WorkspaceSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
    },
    [setSettings]
  );

  const resetDemoData = useCallback(() => {
    setAgents(INITIAL_AGENTS);
    setDocuments(INITIAL_DOCUMENTS);
    setWorkflows(INITIAL_WORKFLOWS);
    setApprovals(INITIAL_APPROVALS);
    setActivities(INITIAL_ACTIVITIES);
    setIntegrations(INITIAL_INTEGRATIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setTeamMembers(INITIAL_TEAM);
    setSettings(INITIAL_SETTINGS);
    setDrafts([]);
    setTasksCompleted(248);
    setTimeSavedHours(42);
  }, [
    setActivities,
    setAgents,
    setApprovals,
    setDocuments,
    setDrafts,
    setIntegrations,
    setNotifications,
    setSettings,
    setTasksCompleted,
    setTeamMembers,
    setTimeSavedHours,
    setWorkflows,
  ]);

  const value = useMemo<AppContextValue>(
    () => ({
      clients,
      agents,
      documents,
      workflows,
      approvals,
      activities,
      integrations,
      notifications,
      teamMembers,
      settings,
      drafts,
      tasksCompleted,
      timeSavedHours,
      getClientById,
      loadClients,
      addClient,
      updateClientStatus,
      deleteClient,
      addAgent,
      toggleAgentStatus,
      runAgent,
      deleteAgent,
      addDocument,
      deleteDocument,
      saveDraft,
      submitContentForApproval,
      addWorkflow,
      updateWorkflow,
      toggleWorkflowStatus,
      runWorkflow,
      deleteWorkflow,
      updateApprovalStatus,
      toggleIntegration,
      markNotificationRead,
      markAllNotificationsRead,
      addTeamMember,
      removeTeamMember,
      updateSettings,
      resetDemoData,
    }),
    [
      clients,
      agents,
      documents,
      workflows,
      approvals,
      activities,
      integrations,
      notifications,
      teamMembers,
      settings,
      drafts,
      tasksCompleted,
      timeSavedHours,
      getClientById,
      loadClients,
      addClient,
      updateClientStatus,
      deleteClient,
      addAgent,
      toggleAgentStatus,
      runAgent,
      deleteAgent,
      addDocument,
      deleteDocument,
      saveDraft,
      submitContentForApproval,
      addWorkflow,
      updateWorkflow,
      toggleWorkflowStatus,
      runWorkflow,
      deleteWorkflow,
      updateApprovalStatus,
      toggleIntegration,
      markNotificationRead,
      markAllNotificationsRead,
      addTeamMember,
      removeTeamMember,
      updateSettings,
      resetDemoData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
