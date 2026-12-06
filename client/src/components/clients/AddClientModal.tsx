import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { ClientIndustry } from '../../types';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';

interface AddClientModalProps {
  open: boolean;
  onClose: () => void;
}

const INDUSTRIES: ClientIndustry[] = [
  'Healthcare',
  'Real Estate',
  'Fitness',
  'E-commerce',
  'Education',
  'Food',
  'SaaS',
  'Finance',
];

export function AddClientModal({ open, onClose }: AddClientModalProps) {
  const { addClient } = useApp();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState<ClientIndustry>('Healthcare');
  const [description, setDescription] = useState('');
  const [brandVoice, setBrandVoice] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;

    const site = website.trim();
    setSaving(true);
    setError('');
    try {
      await addClient({
        name: name.trim(),
        website: site ? (site.startsWith('http') ? site : `https://${site}`) : undefined,
        industry,
        description: description.trim() || undefined,
        brandVoice: brandVoice.trim() || undefined,
        targetAudience: targetAudience.trim() || undefined,
        location: location.trim() || undefined,
      });

      addToast({
        title: 'Client workspace created',
        description: `${name.trim()} is now live in your Clients directory.`,
        variant: 'success',
      });

      setName('');
      setWebsite('');
      setIndustry('Healthcare');
      setDescription('');
      setBrandVoice('');
      setTargetAudience('');
      setLocation('');
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add New Client"
      description="Create a dedicated workspace with brand voice and audience context for AI agents."
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-client-form"
            disabled={saving}
            className="h-10 px-4 rounded-lg bg-[#635BFF] hover:bg-[#5248E5] text-white text-sm font-medium"
          >
            {saving ? 'Saving...' : 'Save Client'}
          </button>
        </>
      }
    >
      <form id="add-client-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cli-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Client / Business Name *
            </label>
            <input
              id="cli-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Apollo Skin Studio"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div>
            <label htmlFor="cli-website" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Website URL
            </label>
            <input
              id="cli-website"
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://apolloskinstudio.in"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cli-industry" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Industry
            </label>
            <select
              id="cli-industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value as ClientIndustry)}
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cli-location" className="block text-xs font-semibold text-[#111827] mb-1.5">
              City / Region
            </label>
            <input
              id="cli-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Bengaluru, KA"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cli-desc" className="block text-xs font-semibold text-[#111827] mb-1.5">
            Business Description
          </label>
          <textarea
            id="cli-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Core services, USP, locations served, and primary business goals..."
            className="w-full p-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cli-voice" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Brand Voice
            </label>
            <input
              id="cli-voice"
              type="text"
              value={brandVoice}
              onChange={(e) => setBrandVoice(e.target.value)}
              placeholder="e.g., Warm, clinical, authoritative"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>

          <div>
            <label htmlFor="cli-audience" className="block text-xs font-semibold text-[#111827] mb-1.5">
              Target Audience
            </label>
            <input
              id="cli-audience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., Urban families aged 25–45"
              className="w-full h-10 px-3 rounded-lg border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#635BFF]"
            />
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
