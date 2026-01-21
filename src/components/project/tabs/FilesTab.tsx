import React from 'react';
import { FileText } from 'lucide-react';
import { Project } from '@/types/api.types';
import { format } from 'date-fns';

interface FilesTabProps {
  project: Project;
}

const FilesTab: React.FC<FilesTabProps> = ({ project }) => {
  if (project.files.length === 0) {
    return (
      <div className="empty-tab">
        <FileText size={48} className="empty-icon" />
        <h3>No files yet</h3>
        <p>Upload files to share with your team.</p>
      </div>
    );
  }

  return (
    <div className="files-tab">
      <div className="files-grid">
        {project.files.map((file, index) => (
          <div key={index} className="file-item">
            <FileText size={24} />
            <span className="file-name">{file.name}</span>
            <span className="file-date">
              {format(new Date(file.uploadedAt), 'MMM d, yyyy')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FilesTab;
