/**
 * ProjectNotes Component
 *
 * Notes section for projects with:
 * - Add note form
 * - Notes list with author and timestamp
 *
 * @validates Requirements 5.11
 */

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send, StickyNote } from 'lucide-react';
import { Button, useToast } from '@/components/common';
import { useHasPermission } from '@/hooks';
import { projectApi } from '@/api/project.api';
import type { Project, ProjectNote } from '@/types/api.types';
import { format, formatDistanceToNow } from 'date-fns';

// ============ Validation Schema ============

const noteSchema = z.object({
  text: z.string().min(1, 'Note cannot be empty').max(1000, 'Note too long'),
});

type NoteFormData = z.infer<typeof noteSchema>;

// ============ Types ============

export interface ProjectNotesProps {
  project: Project;
  onNoteAdded: (project: Project) => void;
}

// ============ Note Item Component ============

interface NoteItemProps {
  note: ProjectNote;
}

const NoteItem: React.FC<NoteItemProps> = ({ note }) => {
  const author = typeof note.createdBy === 'string' ? null : note.createdBy;
  const authorName = author?.name || 'Unknown User';
  const authorAvatar = author?.avatar;

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);

  return (
    <div className="note-item">
      <div className="note-avatar">
        {authorAvatar ? (
          <img src={authorAvatar} alt={authorName} className="avatar-img" />
        ) : (
          <div className="avatar-initials">{getInitials(authorName)}</div>
        )}
      </div>
      <div className="note-content">
        <div className="note-header">
          <span className="note-author">{authorName}</span>
          {note.createdAt && (
            <span className="note-time" title={format(new Date(note.createdAt), 'PPpp')}>
              {formatDistanceToNow(new Date(note.createdAt), { addSuffix: true })}
            </span>
          )}
        </div>
        <p className="note-text">{note.text}</p>
      </div>
    </div>
  );
};

// ============ Main Component ============

export const ProjectNotes: React.FC<ProjectNotesProps> = ({
  project,
  onNoteAdded,
}) => {
  const toast = useToast();
  const canAddNote = useHasPermission('project.update');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoteFormData>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      text: '',
    },
  });

  /**
   * Handle note submission
   */
  const onSubmit = async (data: NoteFormData) => {
    try {
      setIsSubmitting(true);
      const response = await projectApi.addNote(project._id, { text: data.text });

      if (response.data.success) {
        onNoteAdded(response.data.data);
        reset();
        toast.success('Note added successfully');
      }
    } catch (error) {
      toast.error('Failed to add note');
      console.error('Error adding note:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Sort notes by date (newest first)
  const sortedNotes = [...project.notes].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="project-notes">
      {/* Add Note Form */}
      {canAddNote && (
        <form className="add-note-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="note-input-wrapper">
            <textarea
              className={`note-input ${errors.text ? 'error' : ''}`}
              placeholder="Add a note..."
              rows={3}
              {...register('text')}
            />
            {errors.text && (
              <span className="form-error">{errors.text.message}</span>
            )}
          </div>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            leftIcon={<Send size={16} />}
          >
            Add Note
          </Button>
        </form>
      )}

      {/* Notes List */}
      <div className="notes-list">
        {sortedNotes.length === 0 ? (
          <div className="empty-notes">
            <StickyNote size={48} className="empty-icon" />
            <h3>No notes yet</h3>
            <p>Add notes to keep track of important information about this project.</p>
          </div>
        ) : (
          sortedNotes.map((note, index) => (
            <NoteItem key={`${note.createdAt}-${index}`} note={note} />
          ))
        )}
      </div>
    </div>
  );
};

export default ProjectNotes;
