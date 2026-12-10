import React, { createContext, useContext, useMemo, useCallback, useState } from 'react';
import { Client, KnowledgeDocument, WorkspaceSettings } from '../types';
import { DEFAULT_SETTINGS } from '../data/defaultSettings';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { archiveClientApi, createClientApi, fetchClients, updateClientStatusApi } from '../utils/clientsApi';
import { deleteDocumentApi, fetchDocuments, uploadDocumentApi } from '../utils/documentsApi';

interface AppContextValue {
  clients: Client[];
  documents: KnowledgeDocument[];
  settings: WorkspaceSettings;

  getClientById: (id: string) => Client | undefined;
  loadClients: () => Promise<void>;
  addClient: (payload: Parameters<typeof createClientApi>[0]) => Promise<Client>;
  updateClientStatus: (id: string, status: Client['status']) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;

  loadDocuments: () => Promise<void>;
  addDocument: (payload: { file: File; clientId: string; category?: string }) => Promise<KnowledgeDocument>;
  deleteDocument: (id: string) => Promise<void>;

  updateSettings: (partial: Partial<WorkspaceSettings>) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [settings, setSettings] = useLocalStorage<WorkspaceSettings>(
    'agencyos_settings_v1',
    DEFAULT_SETTINGS
  );

  const getClientById = useCallback(
    (id: string) => clients.find((c) => c.id === id),
    [clients]
  );

  const loadClients = useCallback(async () => {
    setClients(await fetchClients());
  }, []);

  const addClient: AppContextValue['addClient'] = useCallback(async (payload) => {
    const created = await createClientApi(payload);
    setClients((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateClientStatus = useCallback(async (id: string, status: Client['status']) => {
    await updateClientStatusApi(id, status);
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
  }, []);

  const deleteClient = useCallback(async (id: string) => {
    await archiveClientApi(id);
    setClients((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const loadDocuments = useCallback(async () => {
    setDocuments(await fetchDocuments());
  }, []);

  const addDocument: AppContextValue['addDocument'] = useCallback(
    async ({ file, clientId, category }) => {
      const created = await uploadDocumentApi(file, clientId, category);
      setDocuments((prev) => [created, ...prev]);
      return created;
    },
    []
  );

  const deleteDocument = useCallback(async (id: string) => {
    await deleteDocumentApi(id);
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const updateSettings = useCallback(
    (partial: Partial<WorkspaceSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
    },
    [setSettings]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      clients,
      documents,
      settings,
      getClientById,
      loadClients,
      addClient,
      updateClientStatus,
      deleteClient,
      loadDocuments,
      addDocument,
      deleteDocument,
      updateSettings,
    }),
    [
      clients,
      documents,
      settings,
      getClientById,
      loadClients,
      addClient,
      updateClientStatus,
      deleteClient,
      loadDocuments,
      addDocument,
      deleteDocument,
      updateSettings,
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
