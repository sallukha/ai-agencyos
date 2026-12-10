import { GitBranch } from 'lucide-react';
import { ComingSoon } from '../components/ui/ComingSoon';

export function WorkflowsPage() {
  return (
    <ComingSoon
      icon={<GitBranch className="h-6 w-6" />}
      title="Workflows"
      description="Automate repeating agency work."
      points={[
        'Content calendar with scheduled posts',
        'Recurring agent runs for each client',
        'Auto-send approved content to publishing',
      ]}
    />
  );
}
