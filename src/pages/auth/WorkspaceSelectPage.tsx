/**
 * WorkspaceSelectPage - Page for selecting or creating a workspace
 *
 * Combines WorkspaceSelector and WorkspaceCreator components
 * to provide a complete workspace selection experience.
 *
 * @validates Requirements 1.5, 1.6, 2.1, 2.2
 */

import { useState } from 'react';
import { WorkspaceSelector, WorkspaceCreator } from '@/components/auth';
import './auth-pages.css';

export function WorkspaceSelectPage() {
  const [showCreator, setShowCreator] = useState(false);

  return (
    <>
      <WorkspaceSelector onCreateNew={() => setShowCreator(true)} />
      <WorkspaceCreator
        isOpen={showCreator}
        onClose={() => setShowCreator(false)}
      />
    </>
  );
}

export default WorkspaceSelectPage;
