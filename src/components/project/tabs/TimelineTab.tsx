import React, { useMemo } from 'react';
import { Project, Task } from '@/types/api.types';
import { format } from 'date-fns';

interface TimelineTabProps {
  project: Project;
  tasks: Task[];
}

const TimelineTab: React.FC<TimelineTabProps> = ({ project, tasks }) => {
  // Build timeline events from project and tasks
  const events = useMemo(() => [
    {
      date: project.createdAt,
      type: 'project',
      title: 'Project Created',
      description: `Project "${project.name}" was created`,
    },
    ...tasks.map((task) => ({
      date: task.createdAt,
      type: 'task',
      title: `Task Added: ${task.title}`,
      description: task.description || '',
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [project, tasks]);

  return (
    <div className="timeline-tab">
      <div className="timeline">
        {events.map((event, index) => (
          <div key={index} className="timeline-item">
            <div className="timeline-marker" />
            <div className="timeline-content">
              <span className="timeline-date">
                {format(new Date(event.date), 'MMM d, yyyy h:mm a')}
              </span>
              <h4 className="timeline-title">{event.title}</h4>
              {event.description && (
                <p className="timeline-description">{event.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TimelineTab;
