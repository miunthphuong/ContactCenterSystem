import Badge from './Badge';
import type { BadgeProps } from './Badge';

type Status =
  | 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'PENDING' | 'RESOLVED' | 'CLOSED'
  | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  | 'DRAFT' | 'SCHEDULED' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'CANCELLED'
  | 'ESCALATED'
  | 'ACTIVE' | 'INACTIVE' | 'LOCKED'
  | 'PUBLISHED' | 'ARCHIVED'
  | string;

const statusConfig: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
  // Conversation / Ticket status
  OPEN: { label: 'Open', variant: 'primary' },
  ASSIGNED: { label: 'Assigned', variant: 'info' },
  IN_PROGRESS: { label: 'In Progress', variant: 'warning' },
  PENDING: { label: 'Pending', variant: 'warning' },
  RESOLVED: { label: 'Resolved', variant: 'success' },
  CLOSED: { label: 'Closed', variant: 'gray' },
  ESCALATED: { label: 'Escalated', variant: 'danger' },
  // Priority
  LOW: { label: 'Low', variant: 'gray' },
  MEDIUM: { label: 'Medium', variant: 'info' },
  HIGH: { label: 'High', variant: 'warning' },
  URGENT: { label: 'Urgent', variant: 'danger' },
  // Campaign
  DRAFT: { label: 'Draft', variant: 'gray' },
  SCHEDULED: { label: 'Scheduled', variant: 'info' },
  RUNNING: { label: 'Running', variant: 'success' },
  PAUSED: { label: 'Paused', variant: 'warning' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'danger' },
  // User status
  ACTIVE: { label: 'Active', variant: 'success' },
  INACTIVE: { label: 'Inactive', variant: 'gray' },
  LOCKED: { label: 'Locked', variant: 'danger' },
  // Article
  PUBLISHED: { label: 'Published', variant: 'success' },
  ARCHIVED: { label: 'Archived', variant: 'gray' },
};

interface StatusBadgeProps {
  status: Status;
  dot?: boolean;
  className?: string;
}

// Re-export BadgeProps type for use in other files
export type { BadgeProps };

export default function StatusBadge({ status, dot, className }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, variant: 'default' as const };
  return (
    <Badge variant={config.variant} dot={dot} className={className}>
      {config.label}
    </Badge>
  );
}
