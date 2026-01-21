/**
 * ProjectDetailPage
 *
 * Project detail page with tabs:
 * - Overview, Tasks, Timeline, Files, Notes, Team
 * - Progress calculation display
 *
 * @validates Requirements 5.9, 5.10
 */

import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Trash2,
  LayoutDashboard,
  CheckSquare,
  Clock,
  FileText,
  StickyNote,
  Users,
} from 'lucide-react';
import {
  Button,
  StatusBadge,
  useToast,
  PermissionButton,
  ConfirmDialog,
  Breadcrumb,
} from '@/components/common';
import { SkeletonCard } from '@/components/common/Skeleton';
import { ProjectForm } from '@/components/project';
import { ProjectNotes } from '@/components/project';
import { ProjectMembers } from '@/components/project';
import { projectApi } from '@/api/project.api';
import { taskApi } from '@/api/task.api';
import type { Project, Task } from '@/types/api.types';

// ============ Lazy Loaded Tabs ============
const OverviewTab = lazy(() => import('@/components/project/tabs/OverviewTab'));
const TasksTab = lazy(() => import('@/components/project/tabs/TasksTab'));
const TimelineTab = lazy(() => import('@/components/project/tabs/TimelineTab'));
const FilesTab = lazy(() => import('@/components/project/tabs/FilesTab'));

// ============ Types ============

type TabId = 'overview' | 'tasks' | 'timeline' | 'files' | 'notes' | 'team';

interface Tab {
  id: TabId;
  label: string;
  icon: React.ReactNode;
}

// ============ Constants ============

const TABS: Tab[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
  { id: 'tasks', label: 'Tasks', icon: <CheckSquare size={16} /> },
  { id: 'timeline', label: 'Timeline', icon: <Clock size={16} /> },
  { id: 'files', label: 'Files', icon: <FileText size={16} /> },
  { id: 'notes', label: 'Notes', icon: <StickyNote size={16} /> },
  { id: 'team', label: 'Team', icon: <Users size={16} /> },
];

// ============ Loading Skeleton for Tabs ============

const TabLoadingSkeleton = () => (
  <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
    <div className="skeleton" style={{ width: '100%', height: '200px', borderRadius: '8px' }} />
    <div className="skeleton" style={{ width: '60%', height: '24px', borderRadius: '4px' }} />
  </div>
);

// ============ Main Component ============

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  // State
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  /**
   * Initialize tab from URL
   */
  useEffect(() => {
    const tab = searchParams.get('tab') as TabId;
    if (tab && TABS.some((t) => t.id === tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  /**
   * Fetch project data
   */
  const fetchProject = useCallback(async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const [projectRes, tasksRes] = await Promise.all([
        projectApi.getProject(id),
        taskApi.getTasks({ project: id, limit: 100 }),
      ]);

      if (projectRes.data.success) {
        setProject(projectRes.data.data);
      }
      if (tasksRes.data.success) {
        setTasks(tasksRes.data.data);
      }
    } catch (error) {
      console.error('Error fetching project:', error);
      navigate('/projects');
    } finally {
      setIsLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  /**
   * Handle tab change
   */
  const handleTabChange = (tabId: TabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  /**
   * Handle project update
   */
  const handleProjectUpdated = (updatedProject: Project) => {
    setProject(updatedProject);
    setShowEditModal(false);
    toast.success('Project updated successfully');
  };

  /**
   * Handle project delete
   */
  const handleDelete = async () => {
    if (!project) return;

    try {
      setIsDeleting(true);
      await projectApi.archiveProject(project._id);
      toast.success('Project archived successfully');
      navigate('/projects');
    } catch (error) {
      toast.error('Failed to archive project');
      console.error('Error archiving project:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  /**
   * Handle note added
   */
  const handleNoteAdded = (updatedProject: Project) => {
    setProject(updatedProject);
  };

  /**
   * Handle member change
   */
  const handleMemberChange = (updatedProject: Project) => {
    setProject(updatedProject);
  };

  /**
   * Render active tab content
   */
  const renderTabContent = () => {
    if (!project) return null;

    return (
      <Suspense fallback={<TabLoadingSkeleton />}>
        {(() => {
          switch (activeTab) {
            case 'overview':
              return <OverviewTab project={project} tasks={tasks} />;
            case 'tasks':
              return <TasksTab tasks={tasks} projectId={project._id} />;
            case 'timeline':
              return <TimelineTab project={project} tasks={tasks} />;
            case 'files':
              return <FilesTab project={project} />;
            case 'notes':
              return (
                <ProjectNotes
                  project={project}
                  onNoteAdded={handleNoteAdded}
                />
              );
            case 'team':
              return (
                <ProjectMembers
                  project={project}
                  onMemberChange={handleMemberChange}
                />
              );
            default:
              return null;
          }
        })()}
      </Suspense>
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="project-detail-page">
        <div className="page-header">
          <SkeletonCard />
        </div>
      </div>
    );
  }

  // Not found
  if (!project) {
    return (
      <div className="project-detail-page">
        <div className="not-found">
          <h2>Project not found</h2>
          <Button onClick={() => navigate('/projects')}>Back to Projects</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="project-detail-page">
      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', path: '/' },
        { label: 'Projects', path: '/projects' },
        { label: project.name }
      ]} />

      {/* Page Header */}
      <div className="page-header">
        <div className="header-left">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/projects')}
            leftIcon={<ArrowLeft size={16} />}
          >
            Back
          </Button>
          <div className="header-title-section">
            <h1 className="page-title">{project.name}</h1>
            <StatusBadge status={project.status} type="project" />
          </div>
        </div>
        <div className="header-actions">
          <PermissionButton
            permission="project.update"
            variant="ghost" // Use ghost for glassy effect
            size="sm"
            onClick={() => setShowEditModal(true)}
            leftIcon={<Edit size={16} />}
          >
            Edit
          </PermissionButton>
          <PermissionButton
            permission="project.delete"
            variant="ghost" // Changed to ghost but maybe keep danger? User asked for "secondary action" vs "destructive but not harsh"
            // "Archive = destructive but not harsh" -> styling it as ghost with danger hover might be best, or a specific glassy-danger class if exists
            // For now, let's stick to the request "Edit & Archive Buttons Polish - Buttons must be glassy pill-style"
            // The global .page-header button { border-radius: 999px } handles the pill shape.
            // Let's use 'outline' for Edit and 'ghost' for Archive to minimize visual noise, or 'danger' if we want to keep it semantic.
            // User said: "Archive = destructive but not harsh". 'danger' variant usually has red bg.
            // Let's try variant="outline" for Archive with a className for custom color if needed, or just rely on the danger prop.
            // Actually, let's use 'outline' for Edit and 'ghost' or 'outline' with danger color for Archive.
            className="text-danger hover:bg-danger-light" 
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
            leftIcon={<Trash2 size={16} />}
          >
            Archive
          </PermissionButton>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-container">
        <div className="tabs" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => handleTabChange(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="tab-content" role="tabpanel">
        {renderTabContent()}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <ProjectForm
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSuccess={handleProjectUpdated}
          project={project}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Archive Project"
        message={`Are you sure you want to archive "${project.name}"? This action can be undone later.`}
        confirmText="Archive"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default ProjectDetailPage;
