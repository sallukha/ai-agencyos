import { Plug } from 'lucide-react';
import { ComingSoon } from '../components/ui/ComingSoon';

export function IntegrationsPage() {
  return (
    <ComingSoon
      icon={<Plug className="h-6 w-6" />}
      title="Integrations"
      description="Connect the tools your agency already uses."
      points={[
        'Social publishing (Instagram, LinkedIn, Facebook)',
        'Google Drive and Notion for client documents',
        'Slack and email notifications',
      ]}
    />
  );
}
