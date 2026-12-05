import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { ContentType } from '../types';
import { generateSimulatedContent } from '../data/mockData';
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

const INITIAL_SAMPLE_BODY = `# Painless Dental Implants in Bengaluru: Cost, Procedure & Recovery Guide

Missing teeth affect far more than your smile—they gradually change how you chew, speak, and feel in everyday conversations. At ABC Dental Clinic across Indiranagar, Koramangala, and Whitefield, our prosthodontic team uses Swiss Straumann titanium implants and CBCT 3D guided placement to restore natural bite function with minimal downtime.

## Who Is a Good Candidate for Dental Implants?
Most healthy adults with one or more missing teeth qualify for implant placement. During your ₹500 initial consultation and complimentary digital X-ray, our specialists evaluate jawbone density, gum health, and bite alignment to map out a tailored treatment plan.

## Step-by-Step Guided Implant Procedure
1. **3D CBCT Digital Scan**: Pinpoints exact nerve pathways and bone volume before any procedure begins.
2. **Gentle Micro-Placement**: Performed under computer-assisted local anesthesia so patients stay relaxed and pain-free.
3. **Healing & Osseointegration**: The biocompatible titanium post bonds securely with natural bone over 8 to 12 weeks.
4. **Custom Zirconia Crown**: Color-matched to adjacent teeth for a seamless, long-lasting finish.

## Dental Implant Cost in Bengaluru (2026)
Single-tooth dental implants at ABC Dental Clinic start at ₹28,000 including abutment and custom zirconia crown, with transparent itemized estimates shared upfront and zero-cost EMI plans available.

## Frequently Asked Questions

### How long do dental implants last?
With routine brushing, flossing, and 6-month hygiene reviews, titanium dental implants routinely last 15 to 25+ years.

### Can I return to work the next day?
Yes. Most working professionals resume desk duties within 24 hours with simple soft-food guidance for the first 3 days.`;

export function ContentStudioPage() {
  const navigate = useNavigate();
  const { clients, drafts, saveDraft, submitContentForApproval } = useApp();
  const { addToast } = useToast();

  const defaultClient = clients[0];
  const [selectedClientId, setSelectedClientId] = useState(defaultClient?.id || '');
  const [contentType, setContentType] = useState<ContentType>('SEO Blog');
  const [topic, setTopic] = useState('Painless Dental Implants in Bengaluru');
  const [audience, setAudience] = useState(
    defaultClient?.targetAudience || 'Urban working professionals aged 26–55'
  );
  const [language, setLanguage] = useState('English (India)');
  const [brandVoice, setBrandVoice] = useState(
    defaultClient?.brandVoice || 'Reassuring, clinically credible, warm, and jargon-free'
  );
  const [length, setLength] = useState('Long-Form (~1,200 words)');
  const [instructions, setInstructions] = useState(
    'Mention Bengaluru clinic locations, include transparent INR pricing ranges, and add 2 patient FAQs.'
  );

  // Editor state
  const [editorTitle, setEditorTitle] = useState(
    'Painless Dental Implants in Bengaluru: Cost, Procedure & Recovery Guide'
  );
  const [seoTitle, setSeoTitle] = useState(
    'Dental Implants in Bengaluru | Cost & Recovery | ABC Dental Clinic'
  );
  const [seoDescription, setSeoDescription] = useState(
    'Explore painless CBCT-guided dental implants at ABC Dental Clinic in Indiranagar & Koramangala. Transparent INR pricing, procedure timeline, and recovery FAQs.'
  );
  const [editorBody, setEditorBody] = useState(INITIAL_SAMPLE_BODY);
  const [editorTab, setEditorTab] = useState<'edit' | 'preview'>('edit');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const selectedClient = clients.find((c) => c.id === selectedClientId) || defaultClient;

  const handleClientChange = (newId: string) => {
    setSelectedClientId(newId);
    const cli = clients.find((c) => c.id === newId);
    if (cli) {
      setAudience(cli.targetAudience);
      setBrandVoice(cli.brandVoice);
    }
  };

  const runGeneration = (customType?: ContentType) => {
    if (!selectedClient) return;
    setIsGenerating(true);
    const resolvedType = customType || contentType;
    window.setTimeout(() => {
      const output = generateSimulatedContent({
        client: selectedClient,
        contentType: resolvedType,
        topic,
        audience,
        language,
        brandVoice,
        length,
        instructions,
      });
      setEditorTitle(output.title);
      setSeoTitle(output.seoTitle);
      setSeoDescription(output.seoDescription);
      setEditorBody(output.body);
      setIsGenerating(false);
      addToast({
        title: `${resolvedType} generated`,
        description: `Drafted using ${selectedClient.name}'s Knowledge Base & brand voice.`,
        variant: 'success',
      });
    }, 520);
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

  const handleSaveDraft = () => {
    if (!selectedClient) return;
    saveDraft({
      clientId: selectedClient.id,
      contentType,
      title: editorTitle.trim() || 'Untitled Draft',
      seoTitle,
      seoDescription,
      targetKeyword: topic,
      body: editorBody,
      wordCount: countWords(editorBody),
      language,
      brandVoice,
      status: 'draft',
    });
    addToast({
      title: 'Draft saved',
      description: 'Stored in Content Studio and linked to the client workspace.',
      variant: 'success',
    });
  };

  const handleSendForApproval = () => {
    if (!selectedClient) return;
    submitContentForApproval({
      title: editorTitle.trim() || 'Untitled Content Asset',
      clientId: selectedClient.id,
      contentType,
      content: editorBody,
      seoTitle,
      seoDescription,
    });
    addToast({
      title: 'Sent for approval',
      description: `Queued for ${selectedClient.name} inside the Approvals module.`,
      variant: 'success',
    });
  };

  const words = countWords(editorBody);
  const readMins = Math.max(1, Math.ceil(words / 210));

  // Simple markdown renderer for clean preview tab
  const renderPreview = (markdown: string) => {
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
                placeholder="e.g., Painless Dental Implants in Bengaluru"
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
                placeholder="Include CTA links, local mentions, compliance caveats, or structure preferences..."
                className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => runGeneration()}
              className="w-full h-11 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] disabled:opacity-70 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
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
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {drafts.slice(0, 4).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setEditorTitle(d.title);
                      setSeoTitle(d.seoTitle);
                      setSeoDescription(d.seoDescription);
                      setEditorBody(d.body);
                      setContentType(d.contentType);
                      setSelectedClientId(d.clientId);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#F8FAFC] border border-transparent hover:border-[#E5E7EB] transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#111827] truncate">{d.title}</p>
                    <p className="text-[11px] text-[#64748B] tabular-nums">
                      {d.contentType} · {d.wordCount} words · {d.updatedAt}
                    </p>
                  </button>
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
                placeholder="Meta Title"
                className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#635BFF]"
              />
              <textarea
                rows={2}
                aria-label="SEO Meta Description"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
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
                  className="w-full p-4 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] leading-relaxed font-sans focus:outline-none focus:border-[#635BFF]"
                />
              </div>
            ) : (
              <div className="p-5 rounded-lg border border-[#E5E7EB] bg-white min-h-[380px] max-h-[500px] overflow-y-auto">
                {renderPreview(editorBody)}
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="px-5 py-4 bg-[#F8FAFC] border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => runGeneration()}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 whitespace-nowrap"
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
              onClick={handleSendForApproval}
              className="h-9 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send for Approval</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
