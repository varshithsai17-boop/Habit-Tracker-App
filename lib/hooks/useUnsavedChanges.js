'use client';

import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';

const UnsavedChangesContext = createContext({
  isDirty: false,
  setDirty: () => {},
  confirmNavigation: () => true,
});

export function UnsavedChangesProvider({ children }) {
  const [isDirty, setIsDirty] = useState(false);
  const dirtyRef = useRef(false);
  dirtyRef.current = isDirty;

  // Browser tab close / refresh
  useEffect(() => {
    const handler = (e) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = 'You have unsaved changes.';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const setDirty = useCallback((val) => {
    setIsDirty(val);
  }, []);

  // Call this before navigating — returns true if OK to proceed
  const confirmNavigation = useCallback(() => {
    if (!dirtyRef.current) return true;
    return window.confirm('You have unsaved changes. Discard and leave?');
  }, []);

  return (
    <UnsavedChangesContext.Provider value={{ isDirty, setDirty, confirmNavigation }}>
      {children}
    </UnsavedChangesContext.Provider>
  );
}

export function useUnsavedChanges() {
  return useContext(UnsavedChangesContext);
}
