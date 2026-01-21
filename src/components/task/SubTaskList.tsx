/**
 * SubTaskList Component
 *
 * Displays and manages subtasks (checklist items) for a task:
 * - Add subtask input
 * - Toggle completion checkbox
 * - Delete subtask button
 *
 * @validates Requirements 6.8
 */

import React, { useState } from 'react';
import { Check, Trash2, Plus } from 'lucide-react';
import { Button, useToast } from '@/components/common';
import { taskApi } from '@/api/task.api';
import type { ChecklistItem, Task } from '@/types/api.types';

// ============ Types ============

export interface SubTaskListProps {
  taskId: string;
  subtasks: ChecklistItem[];
  onUpdate: (task: Task) => void;
  canEdit?: boolean;
}

// ============ Component ============

export const SubTaskList: React.FC<SubTaskListProps> = ({
  taskId,
  subtasks,
  onUpdate,
  canEdit = true,
}) => {
  const toast = useToast();
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  /**
   * Handle adding a new subtask
   */
  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newSubtaskTitle.trim()) return;

    try {
      setIsAdding(true);
      const response = await taskApi.addSubtask(taskId, { title: newSubtaskTitle.trim() });
      
      if (response.data.success) {
        onUpdate(response.data.data);
        setNewSubtaskTitle('');
        toast.success('Subtask added');
      }
    } catch (error) {
      toast.error('Failed to add subtask');
      console.error('Error adding subtask:', error);
    } finally {
      setIsAdding(false);
    }
  };

  /**
   * Handle toggling subtask completion
   */
  const handleToggleSubtask = async (subtaskId: string) => {
    try {
      setTogglingId(subtaskId);
      const response = await taskApi.toggleSubtask(taskId, subtaskId);
      
      if (response.data.success) {
        onUpdate(response.data.data);
      }
    } catch (error) {
      toast.error('Failed to update subtask');
      console.error('Error toggling subtask:', error);
    } finally {
      setTogglingId(null);
    }
  };

  /**
   * Handle deleting a subtask
   */
  const handleDeleteSubtask = async (subtaskId: string) => {
    try {
      setDeletingId(subtaskId);
      const response = await taskApi.deleteSubtask(taskId, subtaskId);
      
      if (response.data.success) {
        onUpdate(response.data.data);
        toast.success('Subtask removed');
      }
    } catch (error) {
      toast.error('Failed to delete subtask');
      console.error('Error deleting subtask:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const completedCount = subtasks.filter((s) => s.completed).length;
  const totalCount = subtasks.length;

  return (
    <div className="subtask-list-container">
      {/* Progress Header */}
      {totalCount > 0 && (
        <div className="subtask-progress">
          <span className="progress-text">
            {completedCount} of {totalCount} completed
          </span>
          <div className="progress-bar-container">
            <div
              className="progress-bar-fill"
              style={{ width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Subtask List */}
      <div className="subtask-list">
        {subtasks.map((subtask) => (
          <div
            key={subtask._id}
            className={`subtask-item ${subtask.completed ? 'completed' : ''}`}
          >
            <div className="subtask-content">
              <button
                type="button"
                className={`subtask-checkbox ${subtask.completed ? 'checked' : ''}`}
                onClick={() => subtask._id && handleToggleSubtask(subtask._id)}
                disabled={!canEdit || togglingId === subtask._id}
                aria-label={subtask.completed ? 'Mark as incomplete' : 'Mark as complete'}
              >
                {subtask.completed && <Check size={12} />}
              </button>
              <span className="subtask-title">{subtask.title}</span>
            </div>
            
            {canEdit && (
              <button
                type="button"
                className="subtask-delete"
                onClick={() => subtask._id && handleDeleteSubtask(subtask._id)}
                disabled={deletingId === subtask._id}
                aria-label="Delete subtask"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Add Subtask Form */}
      {canEdit && (
        <form className="add-subtask-form" onSubmit={handleAddSubtask}>
          <input
            type="text"
            className="subtask-input"
            placeholder="Add a subtask..."
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
            disabled={isAdding}
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!newSubtaskTitle.trim() || isAdding}
            isLoading={isAdding}
          >
            <Plus size={16} />
          </Button>
        </form>
      )}
    </div>
  );
};

export default SubTaskList;
