
import {
  FolderPlus,
  CheckSquare,
  UserPlus,
  FileText,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface FabMenuItem {
  label: string;
  icon: LucideIcon;
  path: string;
  permission: string;
}

export const FAB_MENU_ITEMS: FabMenuItem[] = [
  {
    label: 'Create Project',
    icon: FolderPlus,
    path: '/projects/create',
    permission: 'project.create',
  },
  {
    label: 'Create Task',
    icon: CheckSquare,
    path: '/tasks/create',
    permission: 'task.create',
  },
  {
    label: 'New Lead',
    icon: UserPlus,
    path: '/leads/new',
    permission: 'lead.create',
  },
  {
    label: 'New Invoice',
    icon: FileText,
    path: '/invoices/new',
    permission: 'invoice.create',
  },
  {
    label: 'Invite Member',
    icon: Users,
    path: '/team/invite',
    permission: 'workspace.invite',
  },
];
