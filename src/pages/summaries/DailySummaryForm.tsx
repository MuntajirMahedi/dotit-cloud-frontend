/**
 * DailySummaryForm
 *
 * Modal form for creating daily work summaries:
 * - Tasks worked on selector
 * - Tasks completed selector
 * - Time spent, blockers, notes inputs
 *
 * @validates Requirements 16.2
 */

import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Check, Loader2 } from 'lucide-react';
import { Modal, Button, useToast } from '@/components/common';
import { summaryApi, type CreateDailySummaryRequest } from '@/api/summary.api';
import { taskApi } from '@/api/task.api';
import type { Task, DailySummary, Project } from '@/types/api.types';

// ============ Types ============

interface DailySummaryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (summary: DailySummary) => void;
  editSummary?: DailySummary;
}

interface FormState {
  date: string;
  tasksWorkedOn: string[];
  tasksCompleted: string[];
  timeSpentHours: number;
  timeSpentMinutes: number;
  blockers: string;
  notes: string;
}

// ============ DailySummaryForm Component ============

export const DailySummaryForm: React.FC<DailySummaryFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  editSummary,
}) => {
  const toast = useToast();

  // Form state
  const [formState, setFormState] = useState<FormState>({
    date: format(new Date(), 'yyyy-MM-dd'),
    tasksWorkedOn: [],
    tasksCompleted: [],
    timeSpentHours: 0,
    timeSpentMinutes: 0,
    blockers: '',
    notes: '',
  });

  // Data state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /**
   * Fetch user's tasks
   */
  const fetchTasks = useCallback(async () => {
    try {
      setIsLoadingTasks(true);
      const response = await taskApi.getTasks({ limit: 100 });
      if (response.data.success) {
        setTasks(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setIsLoadingTasks(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchTasks();
    }
  }, [isOpen, fetchTasks]);

  /**
   * Initialize form with edit data
   */
  useEffect(() => {
    if (editSummary) {
      const hours = Math.floor(editSummary.timeSpent / 60);
      const minutes = editSummary.timeSpent % 60;
      setFormState({
        date: editSummary.date.split('T')[0],
        tasksWorkedOn: editSummary.tasksWorkedOn,
        tasksCompleted: editSummary.tasksCompleted,
        timeSpentHours: hours,
        timeSpentMinutes: minutes,
        blockers: editSummary.blockers || '',
        notes: editSummary.notes || '',
      });
    }
  }, [editSummary]);

  /**
   * Handle input change
   */
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  /**
   * Handle number input change
   */
  const handleNumberChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;
    const numValue = parseInt(value, 10) || 0;
    setFormState((prev) => ({ ...prev, [name]: numValue }));
  };

  /**
   * Toggle task selection for worked on
   */
  const toggleTaskWorkedOn = (taskId: string) => {
    setFormState((prev) => {
      const isSelected = prev.tasksWorkedOn.includes(taskId);
      return {
        ...prev,
        tasksWorkedOn: isSelected
          ? prev.tasksWorkedOn.filter((id) => id !== taskId)
          : [...prev.tasksWorkedOn, taskId],
      };
    });
  };

  /**
   * Toggle task selection for completed
   */
  const toggleTaskCompleted = (taskId: string) => {
    setFormState((prev) => {
      const isSelected = prev.tasksCompleted.includes(taskId);
      return {
        ...prev,
        tasksCompleted: isSelected
          ? prev.tasksCompleted.filter((id) => id !== taskId)
          : [...prev.tasksCompleted, taskId],
      };
    });
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate
    if (formState.tasksWorkedOn.length === 0) {
      toast.error('Please select at least one task you worked on');
      return;
    }

    const totalMinutes =
      formState.timeSpentHours * 60 + formState.timeSpentMinutes;
    if (totalMinutes === 0) {
      toast.error('Please enter time spent');
      return;
    }

    setIsSubmitting(true);

    try {
      const data: CreateDailySummaryRequest = {
        date: formState.date,
        tasksWorkedOn: formState.tasksWorkedOn,
        tasksCompleted: formState.tasksCompleted,
        timeSpent: totalMinutes,
        blockers: formState.blockers || undefined,
        notes: formState.notes || undefined,
      };

      const response = editSummary
        ? await summaryApi.updateDailySummary(editSummary._id, data)
        : await summaryApi.createDailySummary(data);

      if (response.data.success) {
        onSuccess(response.data.data);
      }
    } catch (error) {
      toast.error('Failed to save daily summary');
      console.error('Error saving summary:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Get project name helper
   */
  const getProjectName = (project: string | Project): string => {
    if (typeof project === 'string') return '';
    return project.name;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editSummary ? 'Edit Daily Summary' : 'Create Daily Summary'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="summary-form">
        {/* Date */}
        <div className="summary-form-group">
          <label htmlFor="date" className="summary-form-label">
            Date
          </label>
          <input
            type="date"
            id="date"
            name="date"
            value={formState.date}
            onChange={handleInputChange}
            className="summary-form-input"
            max={format(new Date(), 'yyyy-MM-dd')}
          />
        </div>

        {/* Tasks Worked On */}
        <div className="summary-form-group">
          <label className="summary-form-label">
            Tasks Worked On
            <span className="summary-form-hint">
              {' '}
              ({formState.tasksWorkedOn.length} selected)
            </span>
          </label>
          {isLoadingTasks ? (
            <div className="task-selector">
              <div className="task-selector-loading">Loading tasks...</div>
            </div>
          ) : tasks.length === 0 ? (
            <div className="task-selector">
              <div className="task-selector-empty">No tasks available</div>
            </div>
          ) : (
            <div className="task-selector">
              {tasks.map((task) => (
                <TaskSelectorItem
                  key={task._id}
                  task={task}
                  isSelected={formState.tasksWorkedOn.includes(task._id)}
                  onToggle={() => toggleTaskWorkedOn(task._id)}
                  getProjectName={getProjectName}
                />
              ))}
            </div>
          )}
        </div>

        {/* Tasks Completed */}
        <div className="summary-form-group">
          <label className="summary-form-label">
            Tasks Completed
            <span className="summary-form-hint">
              {' '}
              ({formState.tasksCompleted.length} selected)
            </span>
          </label>
          {isLoadingTasks ? (
            <div className="task-selector">
              <div className="task-selector-loading">Loading tasks...</div>
            </div>
          ) : formState.tasksWorkedOn.length === 0 ? (
            <div className="task-selector">
              <div className="task-selector-empty">
                Select tasks worked on first
              </div>
            </div>
          ) : (
            <div className="task-selector">
              {tasks
                .filter((task) => formState.tasksWorkedOn.includes(task._id))
                .map((task) => (
                  <TaskSelectorItem
                    key={task._id}
                    task={task}
                    isSelected={formState.tasksCompleted.includes(task._id)}
                    onToggle={() => toggleTaskCompleted(task._id)}
                    getProjectName={getProjectName}
                  />
                ))}
            </div>
          )}
        </div>

        {/* Time Spent */}
        <div className="summary-form-group">
          <label className="summary-form-label">Time Spent</label>
          <div className="time-input-group">
            <div className="time-input-wrapper">
              <input
                type="number"
                name="timeSpentHours"
                value={formState.timeSpentHours}
                onChange={handleNumberChange}
                className="summary-form-input time-input"
                min="0"
                max="24"
              />
              <span className="time-input-label">hours</span>
            </div>
            <div className="time-input-wrapper">
              <input
                type="number"
                name="timeSpentMinutes"
                value={formState.timeSpentMinutes}
                onChange={handleNumberChange}
                className="summary-form-input time-input"
                min="0"
                max="59"
              />
              <span className="time-input-label">minutes</span>
            </div>
          </div>
        </div>

        {/* Blockers */}
        <div className="summary-form-group">
          <label htmlFor="blockers" className="summary-form-label">
            Blockers (Optional)
          </label>
          <textarea
            id="blockers"
            name="blockers"
            value={formState.blockers}
            onChange={handleInputChange}
            className="summary-form-textarea"
            placeholder="Any blockers or challenges you faced..."
            rows={3}
          />
        </div>

        {/* Notes */}
        <div className="summary-form-group">
          <label htmlFor="notes" className="summary-form-label">
            Notes (Optional)
          </label>
          <textarea
            id="notes"
            name="notes"
            value={formState.notes}
            onChange={handleInputChange}
            className="summary-form-textarea"
            placeholder="Any additional notes or comments..."
            rows={3}
          />
        </div>

        {/* Actions */}
        <div className="modal-actions">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            leftIcon={
              isSubmitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : undefined
            }
          >
            {isSubmitting
              ? 'Saving...'
              : editSummary
              ? 'Update Summary'
              : 'Create Summary'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// ============ Task Selector Item Component ============

interface TaskSelectorItemProps {
  task: Task;
  isSelected: boolean;
  onToggle: () => void;
  getProjectName: (project: string | Project) => string;
}

const TaskSelectorItem: React.FC<TaskSelectorItemProps> = ({
  task,
  isSelected,
  onToggle,
  getProjectName,
}) => {
  return (
    <div
      className={`task-selector-item ${isSelected ? 'selected' : ''}`}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
      role="checkbox"
      aria-checked={isSelected}
      tabIndex={0}
    >
      <div className={`task-selector-checkbox ${isSelected ? 'checked' : ''}`}>
        {isSelected && <Check size={12} />}
      </div>
      <div className="task-selector-info">
        <div className="task-selector-title">{task.title}</div>
        {task.project && (
          <div className="task-selector-project">
            {getProjectName(task.project)}
          </div>
        )}
      </div>
    </div>
  );
};

export default DailySummaryForm;
