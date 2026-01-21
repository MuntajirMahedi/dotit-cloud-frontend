/**
 * KanbanBoard Component
 *
 * Displays tasks in a Kanban board layout with:
 * - 4 columns: To Do, In Progress, Completed, On Hold
 * - Drag-and-drop between columns
 * - Add New button per column
 * - Touch-friendly swipe gestures on mobile
 * - Minimum 44px touch targets
 *
 * @validates Requirements 6.2, 6.3, 23.4, 23.5
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Plus, Inbox, ChevronLeft, ChevronRight } from 'lucide-react';
import { TaskCard } from './TaskCard';
import { PermissionButton } from '@/components/common';
import type { Task, TaskStatus } from '@/types/api.types';

// ============ Types ============

export interface KanbanColumn {
  id: TaskStatus;
  title: string;
  color: string;
}

export interface KanbanBoardProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onTaskMove: (taskId: string, newStatus: TaskStatus) => void;
  onAddTask: (status: TaskStatus) => void;
  isLoading?: boolean;
}

// ============ Column Configuration ============

const KANBAN_COLUMNS: KanbanColumn[] = [
  { id: 'todo', title: 'To Do', color: '#6b7280' },
  { id: 'in_progress', title: 'In Progress', color: '#3b82f6' },
  { id: 'completed', title: 'Completed', color: '#10b981' },
  { id: 'review', title: 'On Hold / Review', color: '#f59e0b' },
];

const MOBILE_BREAKPOINT = 768;
const SWIPE_THRESHOLD = 50;

// ============ Component ============

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  onTaskClick,
  onTaskMove,
  onAddTask,
  isLoading = false,
}) => {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [activeColumnIndex, setActiveColumnIndex] = useState(0);
  
  // Touch gesture refs
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  /**
   * Check for mobile view
   */
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  /**
   * Get tasks for a specific column
   */
  const getColumnTasks = useCallback(
    (status: TaskStatus): Task[] => {
      return tasks.filter((task) => task.status === status);
    },
    [tasks]
  );

  /**
   * Handle drag start
   */
  const handleDragStart = (e: React.DragEvent, task: Task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task._id);
    
    // Add dragging class after a small delay for visual feedback
    const target = e.target as HTMLElement;
    setTimeout(() => {
      target.classList.add('dragging');
    }, 0);
  };

  /**
   * Handle drag end
   */
  const handleDragEnd = (e: React.DragEvent) => {
    const target = e.target as HTMLElement;
    target.classList.remove('dragging');
    setDraggedTask(null);
    setDragOverColumn(null);
  };

  /**
   * Handle drag over column
   */
  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  };

  /**
   * Handle drag leave column
   */
  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  /**
   * Handle drop on column
   */
  const handleDrop = (e: React.DragEvent, newStatus: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(null);

    if (draggedTask && draggedTask.status !== newStatus) {
      onTaskMove(draggedTask._id, newStatus);
    }
    
    setDraggedTask(null);
  };

  /**
   * Handle touch start for swipe navigation
   * @validates Requirements 23.5
   */
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isMobile) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }, [isMobile]);

  /**
   * Handle touch end for swipe navigation between columns
   * @validates Requirements 23.5
   */
  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isMobile || touchStartX.current === null || touchStartY.current === null) return;

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const deltaX = touchEndX - touchStartX.current;
    const deltaY = Math.abs(touchEndY - touchStartY.current);

    // Only handle horizontal swipes (deltaY should be small)
    if (Math.abs(deltaX) > SWIPE_THRESHOLD && deltaY < SWIPE_THRESHOLD) {
      if (deltaX < 0 && activeColumnIndex < KANBAN_COLUMNS.length - 1) {
        // Swipe left - go to next column
        setActiveColumnIndex(prev => prev + 1);
      } else if (deltaX > 0 && activeColumnIndex > 0) {
        // Swipe right - go to previous column
        setActiveColumnIndex(prev => prev - 1);
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  }, [isMobile, activeColumnIndex]);

  /**
   * Navigate to previous column (mobile)
   */
  const goToPrevColumn = () => {
    if (activeColumnIndex > 0) {
      setActiveColumnIndex(prev => prev - 1);
    }
  };

  /**
   * Navigate to next column (mobile)
   */
  const goToNextColumn = () => {
    if (activeColumnIndex < KANBAN_COLUMNS.length - 1) {
      setActiveColumnIndex(prev => prev + 1);
    }
  };

  /**
   * Render column navigation dots for mobile
   */
  const renderColumnDots = () => (
    <div className="kanban-column-dots">
      {KANBAN_COLUMNS.map((column, index) => (
        <button
          key={column.id}
          className={`kanban-dot ${index === activeColumnIndex ? 'active' : ''}`}
          onClick={() => setActiveColumnIndex(index)}
          aria-label={`Go to ${column.title}`}
        />
      ))}
    </div>
  );

  // Mobile view - show one column at a time with swipe
  if (isMobile) {
    const activeColumn = KANBAN_COLUMNS[activeColumnIndex];
    const columnTasks = getColumnTasks(activeColumn.id);

    return (
      <div 
        className="kanban-board mobile"
        ref={boardRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Mobile navigation header */}
        <div className="kanban-mobile-nav">
          <button
            className="kanban-nav-btn"
            onClick={goToPrevColumn}
            disabled={activeColumnIndex === 0}
            aria-label="Previous column"
          >
            <ChevronLeft size={24} />
          </button>
          
          <div className="kanban-mobile-title">
            <span className="column-name">{activeColumn.title}</span>
            <span className="column-count">{columnTasks.length}</span>
          </div>
          
          <button
            className="kanban-nav-btn"
            onClick={goToNextColumn}
            disabled={activeColumnIndex === KANBAN_COLUMNS.length - 1}
            aria-label="Next column"
          >
            <ChevronRight size={24} />
          </button>
        </div>

        {/* Column dots indicator */}
        {renderColumnDots()}

        {/* Active column content */}
        <div className="kanban-column mobile-column">
          <div className="kanban-column-header-mobile">
            <PermissionButton
              permission="task.create"
              onClick={() => onAddTask(activeColumn.id)}
              variant="primary"
              size="sm"
              className="kanban-add-btn-mobile"
              aria-label={`Add task to ${activeColumn.title}`}
              fallback="hide"
            >
              <Plus size={16} />
              <span>Add Task</span>
            </PermissionButton>
          </div>

          <div className="kanban-column-content">
            <div className="kanban-cards">
              {isLoading ? (
                Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="task-card skeleton">
                    <div className="skeleton-line" style={{ width: '80%', height: 16 }} />
                    <div className="skeleton-line" style={{ width: '60%', height: 12, marginTop: 8 }} />
                    <div className="skeleton-line" style={{ width: '100%', height: 40, marginTop: 12 }} />
                  </div>
                ))
              ) : columnTasks.length === 0 ? (
                <div className="kanban-empty">
                  <Inbox size={24} className="empty-icon" />
                  <span className="empty-text">No tasks</span>
                </div>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    onClick={() => onTaskClick(task)}
                    isDragging={false}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Desktop view - all columns visible
  return (
    <div className="kanban-board" ref={boardRef}>
      {KANBAN_COLUMNS.map((column) => {
        const columnTasks = getColumnTasks(column.id);
        const isDragOver = dragOverColumn === column.id;

        return (
          <div key={column.id} className="kanban-column">
            {/* Column Header */}
            <div className={`kanban-column-header status-${column.id}`}>
              <div className="kanban-column-title">
                <span className="column-name">{column.title}</span>
                <span className="column-count">{columnTasks.length}</span>
              </div>
              <PermissionButton
                permission="task.create"
                onClick={() => onAddTask(column.id)}
                variant="ghost"
                size="sm"
                className="kanban-add-btn"
                aria-label={`Add task to ${column.title}`}
                fallback="hide"
              >
                <Plus size={16} />
              </PermissionButton>
            </div>

            {/* Column Content */}
            <div
              className="kanban-column-content"
              onDragOver={(e) => handleDragOver(e, column.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              <div
                className={`kanban-cards ${isDragOver ? 'drag-over' : ''}`}
              >
                {isLoading ? (
                  // Loading skeleton
                  Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="task-card skeleton">
                      <div className="skeleton-line" style={{ width: '80%', height: 16 }} />
                      <div className="skeleton-line" style={{ width: '60%', height: 12, marginTop: 8 }} />
                      <div className="skeleton-line" style={{ width: '100%', height: 40, marginTop: 12 }} />
                    </div>
                  ))
                ) : columnTasks.length === 0 ? (
                  <div className="kanban-empty">
                    <Inbox size={24} className="empty-icon" />
                    <span className="empty-text">No tasks</span>
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task._id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task)}
                      onDragEnd={handleDragEnd}
                    >
                      <TaskCard
                        task={task}
                        onClick={() => onTaskClick(task)}
                        isDragging={draggedTask?._id === task._id}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default KanbanBoard;
