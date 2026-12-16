import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Wand2,
  Save,
  RefreshCw,
  Copy,
  Send,
  FileText,
  ListTree,
  Tags,
  Share2,
  Globe,
  ShoppingBag,
  ClipboardList,
  Check,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import type { ContentType, GeneratedContentItem } from '../types';
import { archiveDraftApi, fetchDrafts, generateDraftApi, updateDraftApi } from '../utils/contentApi';
import FactCheckPanel from '../components/FactCheckPanel';
import { submitForApprovalApi } from '../utils/approvalsApi';
import { countWords } from '../utils/helpers';

const CONTENT_TYPES: Array<{
  type: ContentType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: 'SEO Blog', label: 'SEO Blog', icon: FileText },
  { type: 'Blog Outline', label: 'Blog Outline', icon: ListTree },
  { type: 'Meta Title & Description', label: 'Meta Tags', icon: Tags },
  { type: 'Social Media Caption', label: 'Social Caption', icon: Share2 },
  { type: 'Website Copy', label: 'Website Copy', icon: Globe },
  { type: 'Product Description', label: 'Product Copy', icon: ShoppingBag },
  { type: 'Content Brief', label: 'Content Brief', icon: ClipboardList },
];

const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Please try again.');

export function ContentStudioPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { clients } = useApp();
  const { addToast } = useToast();

  const defaultClient = clients[0];
  const [selectedClientId, setSelectedClientId] = useState(defaultClient?.id || '');
  const [contentType, setContentType] = useState<ContentType>('SEO Blog');
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState(defaultClient?.targetAudience || '');
  const [language, setLanguage] = useState('English (India)');
  const [brandVoice, setBrandVoice] = useState(defaultClient?.brandVoice || '');
  const [length, setLength] = useState('Medium (~800 words)');
  const [instructions, setInstructions] = useState('');
  const [lastInstructions, setLastInstructions] = useState('');

  // Editor state
  const [editorTitle, setEditorTitle] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [editorBody, setEditorBody] = useState('');
  const [editorTab, setEditorTab] = useState<'edit' | 'preview'>('edit');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [drafts, setDrafts] = useState<GeneratedContentItem[]>([]);
  const [currentDraft, setCurrentDraft] = useState<GeneratedContentItem | null>(null);

  useEffect(() => {
    if (contentType === 'Social Media Caption') setLength('Short (~100 words)');
    else setLength((prev) => (prev === 'Short (~100 words)' ? 'Medium (~800 words)' : prev));
  }, [contentType]);

  const selectedClient = clients.find((c) => c.id === selectedClientId) || defaultClient;
  const locked = currentDraft !== null && currentDraft.status !== 'draft';

  useEffect(() => {
    if (!selectedClientId && defaultClient) {
      setSelectedClientId(defaultClient.id);
      setAudience(defaultClient.targetAudience);
      setBrandVoice(defaultClient.brandVoice);
    }
  }, [defaultClient, selectedClientId]);

  useEffect(() => {
    if (!selectedClientId) {
      setDrafts([]);
      return;
    }
    let cancelled = false;
    fetchDrafts(selectedClientId)
      .then((list) => {
        if (!cancelled) setDrafts(list);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          addToast({ title: 'Could not load drafts', description: errorText(error), variant: 'error' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedClientId, addToast]);

  const handleClientChange = (newId: string) => {
    setSelectedClientId(newId);
    setDrafts([]);
    setCurrentDraft(null);
    setEditorTitle('');
    setSeoTitle('');
    setSeoDescription('');
    setEditorBody('');
    setTopic('');
    const cli = clients.find((c) => c.id === newId);
    if (cli) {
      setAudience(cli.targetAudience);
      setBrandVoice(cli.brandVoice);
    }
  };

  const loadIntoEditor = (draft: GeneratedContentItem) => {
    setCurrentDraft(draft);
    setSelectedClientId(draft.clientId);
    setEditorTitle(draft.title);
    setSeoTitle(draft.seoTitle);
    setSeoDescription(draft.seoDescription);
    setEditorBody(draft.body);
    setContentType(draft.contentType);
    setTopic(draft.targetKeyword || draft.title);
    if (draft.language) setLanguage(draft.language);
    if (draft.brandVoice) setBrandVoice(draft.brandVoice);
  };

  // Agents page links include the client and draft to open in the editor.
  const pendingClientId = searchParams.get('client');
  const pendingDraftId = searchParams.get('draft');

  useEffect(() => {
    if (!pendingClientId || pendingClientId === selectedClientId) return;
    if (!clients.some((c) => c.id === pendingClientId)) return;
    handleClientChange(pendingClientId);
  }, [pendingClientId, selectedClientId, clients]);

  useEffect(() => {
    if (!pendingDraftId) return;
    const target = drafts.find((d) => d.id === pendingDraftId);
    if (!target) return;
    loadIntoEditor(target);
    setSearchParams({}, { replace: true });
  }, [drafts, pendingDraftId]);

  const runGeneration = async (regenerate = false) => {
    if (!selectedClient || isGenerating) return;
    if (topic.trim().length < 5) {
      addToast({
        title: 'Add a topic first',
        description: 'Write at least a few words about what the content should cover.',
        variant: 'error',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const usedInstructions = regenerate ? lastInstructions : instructions.trim();
      const brief = [
        `Topic: ${topic.trim()}`,
        usedInstructions && `Additional instructions: ${usedInstructions}`,
      ]
        .filter(Boolean)
        .join('\n');

      const result = await generateDraftApi({
        clientId: selectedClient.id,
        brief,
        contentType,
        options: {
          targetKeyword: topic.trim(),
          audience: audience.trim(),
          language,
          length,
          brandVoice: brandVoice.trim(),
        },
      });

      loadIntoEditor(result.draft);
      setLastInstructions(usedInstructions);
      if (!regenerate) setInstructions('');
      setDrafts((prev) => [result.draft, ...prev]);
      addToast({
        title: `${contentType} generated`,
        description: result.usedKnowledge
          ? `Drafted using ${selectedClient.name}'s Knowledge Base and brand voice.`
          : `No matching documents found. Drafted from ${selectedClient.name}'s client profile only.`,
        variant: result.usedKnowledge ? 'success' : 'info',
      });
      if (result.truncated) {
        addToast({
          title: 'Draft may be cut short',
          description: 'The AI hit its length limit. Try a shorter length or Regenerate.',
          variant: 'warning',
        });
      }
    } catch (error) {
      addToast({ title: 'Could not generate content', description: errorText(error), variant: 'error' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${editorTitle}\n\n${editorBody}`);
      setCopied(true);
      addToast({ title: 'Copied to clipboard', variant: 'info' });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      addToast({ title: 'Copy ready', description: 'Select content from the editor to copy.', variant: 'info' });
    }
  };

  const handleSaveDraft = async () => {
    if (isSaving || isSending || locked) return;
    if (!currentDraft) {
      addToast({
        title: 'Generate content first',
        description: 'Drafts are created when you generate. Then edit and save your changes.',
        variant: 'info',
      });
      return;
    }
    if (!editorBody.trim()) {
      addToast({ title: 'Content is empty', variant: 'error' });
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateDraftApi(currentDraft.id, {
        title: editorTitle.trim() || 'Untitled Draft',
        body: editorBody,
        meta: {
          seoTitle,
          seoDescription,
          targetKeyword: topic.trim(),
          language,
          brandVoice: brandVoice.trim(),
          audience: audience.trim(),
          length,
        },
      });
      setCurrentDraft(updated);
      setDrafts((prev) => prev.map((draft) => (draft.id === updated.id ? updated : draft)));
      addToast({
        title: 'Draft saved',
        description: 'Your changes were saved to this client workspace.',
        variant: 'success',
      });
    } catch (error) {
      addToast({ title: 'Could not save draft', description: errorText(error), variant: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async (draft: GeneratedContentItem) => {
    if (!window.confirm(`Archive "${draft.title}"?`)) return;
    try {
      await archiveDraftApi(draft.id);
      setDrafts((prev) => prev.filter((item) => item.id !== draft.id));
      if (currentDraft?.id === draft.id) {
        setCurrentDraft(null);
        setEditorTitle('');
        setSeoTitle('');
        setSeoDescription('');
        setEditorBody('');
      }
      addToast({ title: 'Draft archived', variant: 'warning' });
    } catch (error) {
      addToast({ title: 'Could not archive draft', description: errorText(error), variant: 'error' });
    }
  };

  const handleSendForApproval = async () => {
    if (!currentDraft) {
      addToast({
        title: 'Generate content first',
        description: 'Only saved drafts can be sent for approval.',
        variant: 'info',
      });
      return;
    }
    if (locked || isSending || isSaving) return;
    if (!editorBody.trim()) {
      addToast({ title: 'Nothing to send', description: 'The draft is empty.', variant: 'error' });
      return;
    }

    setIsSending(true);
    try {
      const saved = await updateDraftApi(currentDraft.id, {
        title: editorTitle.trim() || 'Untitled Draft',
        body: editorBody,
        meta: {
          seoTitle,
          seoDescription,
          targetKeyword: topic.trim(),
          language,
          brandVoice: brandVoice.trim(),
          audience: audience.trim(),
          length,
        },
      });
      setCurrentDraft(saved);
      setDrafts((prev) => prev.map((draft) => (draft.id === saved.id ? saved : draft)));

      await submitForApprovalApi(saved.id);
      window.dispatchEvent(new Event('notifications:changed'));
      const sent = { ...saved, status: 'in_review' as const };
      setCurrentDraft(sent);
      setDrafts((prev) => prev.map((draft) => (draft.id === sent.id ? sent : draft)));

      const clientName = clients.find((client) => client.id === sent.clientId)?.name ?? 'the client';
      addToast({
        title: 'Sent for approval',
        description: `Queued for ${clientName} in the Approvals module.`,
        variant: 'success',
      });
    } catch (error) {
      addToast({ title: 'Could not send for approval', description: errorText(error), variant: 'error' });
    } finally {
      setIsSending(false);
    }
  };

  const words = countWords(editorBody);
  const readMins = Math.max(1, Math.ceil(words / 210));

  // Simple markdown renderer for clean preview tab
  const renderPreview = (markdown: string) => {
    if (!markdown.trim()) {
      return <p className="text-sm text-[#64748B]">Nothing to preview yet.</p>;
    }
    return markdown.split('\n').map((line, i) => {
      if (line.startsWith('# ')) {
        return (
          <h1 key={i} className="text-xl font-bold text-[#111827] mt-2 mb-3">
            {line.slice(2)}
          </h1>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h2 key={i} className="text-base font-bold text-[#111827] mt-5 mb-2">
            {line.slice(3)}
          </h2>
        );
      }
      if (line.startsWith('### ')) {
        return (
          <h3 key={i} className="text-sm font-semibold text-[#111827] mt-4 mb-1.5">
            {line.slice(4)}
          </h3>
        );
      }
      if (line.startsWith('- ') || /^\d+\.\s/.test(line)) {
        return (
          <p key={i} className="text-sm text-[#334155] leading-relaxed pl-3 my-1">
            {line}
          </p>
        );
      }
      if (!line.trim()) {
        return <div key={i} className="h-2" />;
      }
      return (
        <p key={i} className="text-sm text-[#334155] leading-relaxed my-1.5">
          {line.replace(/\*\*/g, '')}
        </p>
      );
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">AI Content Studio</h1>
          <p className="text-sm text-[#64748B] mt-1">
            Research, create and optimize marketing content using AI.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/approvals')}
          className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] self-start sm:self-auto whitespace-nowrap"
        >
          View Approvals Queue
        </button>
      </div>

      {clients.length === 0 && (
        <p className="text-sm text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3">
          Create a client first. Every piece of content is written for a client.
        </p>
      )}

      {/* Content Type Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {CONTENT_TYPES.map((item) => {
          const Icon = item.icon;
          const active = contentType === item.type;
          return (
            <button
              key={item.type}
              type="button"
              onClick={() => setContentType(item.type)}
              className={`px-3 py-2.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                active
                  ? 'border-[#635BFF] bg-[#635BFF]/[0.06] text-[#635BFF]'
                  : 'border-[#E5E7EB] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#111827]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="text-xs font-semibold truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Content Generation Form */}
        <section className="lg:col-span-5 bg-white rounded-xl border border-[#E5E7EB] p-5 space-y-4">
          <div className="pb-3 border-b border-[#F1F5F9]">
            <h2 className="text-sm font-semibold text-[#111827]">Brief &amp; Generation Controls</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Grounded automatically in the selected client&apos;s Knowledge Base.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label htmlFor="cs-client" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Select Client
              </label>
              <select
                id="cs-client"
                value={selectedClientId}
                disabled={isGenerating}
                onChange={(e) => handleClientChange(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.industry})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cs-type" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Content Type
              </label>
              <select
                id="cs-type"
                value={contentType}
                onChange={(e) => setContentType(e.target.value as ContentType)}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              >
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct.type} value={ct.type}>
                    {ct.type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cs-topic" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Topic / Primary Keyword
              </label>
              <input
                id="cs-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={200}
                placeholder="e.g., Why cricket teams need online scoring"
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label htmlFor="cs-audience" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Target Audience
              </label>
              <input
                id="cs-audience"
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                maxLength={300}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cs-lang" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Target Language
                </label>
                <select
                  id="cs-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
                >
                  <option value="English (India)">English (India)</option>
                  <option value="English (Global)">English (Global)</option>
                  <option value="Hinglish">Hinglish</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Marathi">Marathi</option>
                </select>
              </div>

              <div>
                <label htmlFor="cs-length" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Content Length
                </label>
                <select
                  id="cs-length"
                  value={length}
                  onChange={(e) => setLength(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
                >
                  <option value="Short (~100 words)">Caption (~100 words)</option>
                  <option value="Short (~400 words)">Short (~400 words)</option>
                  <option value="Medium (~800 words)">Medium (~800 words)</option>
                  <option value="Long-Form (~1,200 words)">Long-Form (~1,200 words)</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="cs-voice" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Brand Voice
              </label>
              <input
                id="cs-voice"
                type="text"
                value={brandVoice}
                onChange={(e) => setBrandVoice(e.target.value)}
                maxLength={1000}
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <div>
              <label htmlFor="cs-inst" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Additional Instructions
              </label>
              <textarea
                id="cs-inst"
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                maxLength={1500}
                placeholder="Include CTA links, local mentions, compliance caveats, or structure preferences..."
                className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <button
              type="button"
              disabled={isGenerating || !selectedClient}
              onClick={() => void runGeneration()}
              className="w-full h-11 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating {contentType}...</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  <span>Generate Content</span>
                </>
              )}
            </button>
          </div>

          {drafts.length > 0 && (
            <div className="pt-4 border-t border-[#E5E7EB]">
              <p className="text-xs font-semibold text-[#64748B] mb-2">Saved Drafts ({drafts.length})</p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {drafts.map((d) => (
                  <div
                    key={d.id}
                    className={`flex items-center gap-1 rounded-lg border transition-colors ${
                      currentDraft?.id === d.id
                        ? 'border-[#635BFF]/40 bg-[#635BFF]/[0.04]'
                        : 'border-transparent hover:bg-[#F8FAFC] hover:border-[#E5E7EB]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadIntoEditor(d)}
                      className="flex-1 min-w-0 text-left px-3 py-2"
                    >
                      <p className="text-xs font-semibold text-[#111827] truncate">{d.title}</p>
                      <p className="text-[11px] text-[#64748B] tabular-nums">
                        {d.contentType} · {d.wordCount} words · {d.updatedAt}
                        {d.status !== 'draft' ? ` · ${d.status.replace('_', ' ')}` : ''}
                      </p>
                    </button>
                    {(d.status === 'draft' || d.status === 'rejected') && (
                      <button
                        type="button"
                        onClick={() => void handleArchive(d)}
                        disabled={isSending && currentDraft?.id === d.id}
                        aria-label={`Archive ${d.title}`}
                        className="h-7 w-7 mr-1 rounded-md flex items-center justify-center text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 disabled:opacity-60 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Generated Content Editor */}
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E5E7EB] overflow-hidden flex flex-col">
          {/* Editor Header Toolbar */}
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]">
            <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg">
              <button
                type="button"
                onClick={() => setEditorTab('edit')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  editorTab === 'edit'
                    ? 'bg-[#635BFF]/[0.1] text-[#635BFF]'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                Editor
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('preview')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  editorTab === 'preview'
                    ? 'bg-[#635BFF]/[0.1] text-[#635BFF]'
                    : 'text-[#64748B] hover:text-[#111827]'
                }`}
              >
                Preview
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-[#64748B] font-mono tabular-nums">
              <span>{words} words</span>
              <span aria-hidden="true">·</span>
              <span>{readMins} min read</span>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {locked && currentDraft && (
              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-xs text-[#475569]">
                {currentDraft.status === 'in_review' && 'This draft is waiting for approval and cannot be edited.'}
                {currentDraft.status === 'approved' && 'This draft was approved and is locked.'}
                {currentDraft.status === 'rejected' && 'This draft was rejected. You can archive it from the list.'}
              </div>
            )}

            {/* Title */}
            <div>
              <label htmlFor="ed-title" className="block text-xs font-semibold text-[#64748B] mb-1">
                Document Title
              </label>
              <input
                id="ed-title"
                type="text"
                value={editorTitle}
                onChange={(e) => setEditorTitle(e.target.value)}
                readOnly={locked}
                maxLength={200}
                placeholder="Title appears here after you generate"
                className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] font-display font-semibold text-base text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            {/* SEO Metadata */}
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111827]">SEO Metadata</span>
                <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                  Title {seoTitle.length}/60 · Desc {seoDescription.length}/160
                </span>
              </div>
              <input
                type="text"
                aria-label="SEO Meta Title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                readOnly={locked}
                maxLength={120}
                placeholder="Meta Title"
                className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
              <textarea
                rows={2}
                aria-label="SEO Meta Description"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                readOnly={locked}
                maxLength={300}
                placeholder="Meta Description"
                className="w-full p-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#475569] focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            {/* Body Editor or Preview */}
            {editorTab === 'edit' ? (
              <div>
                <label htmlFor="ed-body" className="block text-xs font-semibold text-[#64748B] mb-1.5">
                  Content Workspace
                </label>
                <textarea
                  id="ed-body"
                  rows={16}
                  value={editorBody}
                  onChange={(e) => setEditorBody(e.target.value)}
                  readOnly={locked}
                  placeholder="Fill in the brief on the left and click Generate Content. The draft appears here for you to edit."
                  className="w-full p-4 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] leading-relaxed font-sans focus:outline-none focus:border-[#635BFF]"
                />
              </div>
            ) : (
              <div className="p-5 rounded-lg border border-[#E5E7EB] bg-white min-h-[380px] max-h-[500px] overflow-y-auto">
                {renderPreview(editorBody)}
              </div>
            )}

            {currentDraft && <FactCheckPanel factCheck={currentDraft.factCheck} />}
            {currentDraft && (
              <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
                <p className="text-xs font-semibold text-[#111827] mb-2">Sources used</p>
                {currentDraft.sources && currentDraft.sources.length > 0 ? (
                  <ul className="space-y-2">
                    {currentDraft.sources.map((source, i) => (
                      <li key={`${source.fileName}-${source.chunkIndex}-${i}`}>
                        <p className="text-xs font-medium text-[#111827]">
                          {source.fileName}{' '}
                          <span className="font-normal text-[#64748B]">
                            · part {source.chunkIndex + 1} · {Math.round(source.score * 100)}% match
                          </span>
                        </p>
                        <p className="text-[11px] text-[#64748B] leading-snug line-clamp-2">{source.excerpt}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#64748B]">
                    No Knowledge Base documents were used. This draft is based on the client profile only.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={isSaving || isSending || locked}
                onClick={() => void handleSaveDraft()}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] disabled:opacity-60 text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
              </button>
              <button
                type="button"
                disabled={isGenerating || !selectedClient}
                onClick={() => void runGeneration(true)}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] disabled:opacity-60 text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>Regenerate</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Content'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleSendForApproval()}
              disabled={locked || isSending || isSaving || !currentDraft}
              className="h-9 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {isSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span>{isSending ? 'Sending...' : 'Send for Approval'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
