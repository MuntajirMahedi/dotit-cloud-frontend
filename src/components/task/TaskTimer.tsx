/**
 * TaskTimer Component
 *
 * Timer controls for task time tracking:
 * - Start/Pause/Stop buttons
 * - Running time display (HH:MM:SS)
 * - Persist timer state in localStorage
 *
 * @validates Requirements 6.9, 6.10
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, Square } from 'lucide-react';
import { useToast, PermissionButton } from '@/components/common';
import { taskApi } from '@/api/task.api';
import type { Task, TaskTimer as TaskTimerType } from '@/types/api.types';

// ============ Types ============

export interface TaskTimerProps {
  taskId: string;
  timers: TaskTimerType[];
  onUpdate: (task: Task) => void;
}

interface LocalTimerState {
  taskId: string;
  startTime: number;
  elapsed: number;
  isRunning: boolean;
}

// ============ Constants ============

const TIMER_STORAGE_KEY = 'dotit_task_timer';

// ============ Helper Functions ============

/**
 * Format milliseconds to HH:MM:SS
 */
const formatTime = (ms: number): string => {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    hours.toString().padStart(2, '0'),
    minutes.toString().padStart(2, '0'),
    seconds.toString().padStart(2, '0'),
  ].join(':');
};

/**
 * Calculate total time from timers array
 */
const calculateTotalTime = (timers: TaskTimerType[]): number => {
  return timers.reduce((total, timer) => total + (timer.duration || 0), 0);
};

/**
 * Get active timer from timers array
 */
const getActiveTimer = (timers: TaskTimerType[]): TaskTimerType | undefined => {
  return timers.find((timer) => timer.isRunning);
};

// ============ Component ============

export const TaskTimer: React.FC<TaskTimerProps> = ({
  taskId,
  timers,
  onUpdate,
}) => {
  const toast = useToast();
  const intervalRef = useRef<number | null>(null);
  
  const [currentTime, setCurrentTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  /**
   * Load timer state from localStorage
   */
  const loadLocalTimerState = useCallback((): LocalTimerState | null => {
    try {
      const stored = localStorage.getItem(TIMER_STORAGE_KEY);
      if (stored) {
        const state = JSON.parse(stored) as LocalTimerState;
        if (state.taskId === taskId) {
          return state;
        }
      }
    } catch (error) {
      console.error('Error loading timer state:', error);
    }
    return null;
  }, [taskId]);

  /**
   * Save timer state to localStorage
   */
  const saveLocalTimerState = useCallback((state: LocalTimerState | null) => {
    try {
      if (state) {
        localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
      } else {
        localStorage.removeItem(TIMER_STORAGE_KEY);
      }
    } catch (error) {
      console.error('Error saving timer state:', error);
    }
  }, []);

  /**
   * Initialize timer state from server and localStorage
   */
  useEffect(() => {
    const activeTimer = getActiveTimer(timers);
    const localState = loadLocalTimerState();

    if (activeTimer) {
      // Timer is running on server
      setIsRunning(true);
      
      // Calculate elapsed time since timer started
      const startTime = new Date(activeTimer.start).getTime();
      const elapsed = Date.now() - startTime;
      setCurrentTime(elapsed);

      // Update local state
      saveLocalTimerState({
        taskId,
        startTime,
        elapsed,
        isRunning: true,
      });
    } else if (localState && localState.isRunning) {
      // Timer was running locally but server doesn't show it
      // This might happen if the page was refreshed during a timer
      const elapsed = Date.now() - localState.startTime;
      setCurrentTime(elapsed);
      setIsRunning(true);
    } else {
      setIsRunning(false);
      setCurrentTime(0);
    }
  }, [taskId, timers, loadLocalTimerState, saveLocalTimerState]);

  /**
   * Update timer display every second when running
   */
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = window.setInterval(() => {
        setCurrentTime((prev) => prev + 1000);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  /**
   * Handle start timer
   */
  const handleStart = async () => {
    try {
      setIsLoading(true);
      const response = await taskApi.startTimer(taskId);
      
      if (response.data.success) {
        const startTime = Date.now();
        setIsRunning(true);
        setCurrentTime(0);
        
        saveLocalTimerState({
          taskId,
          startTime,
          elapsed: 0,
          isRunning: true,
        });
        
        onUpdate(response.data.data);
        toast.success('Timer started');
      }
    } catch (error) {
      toast.error('Failed to start timer');
      console.error('Error starting timer:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle pause timer
   */
  const handlePause = async () => {
    try {
      setIsLoading(true);
      const response = await taskApi.pauseTimer(taskId);
      
      if (response.data.success) {
        setIsRunning(false);
        
        const localState = loadLocalTimerState();
        if (localState) {
          saveLocalTimerState({
            ...localState,
            elapsed: currentTime,
            isRunning: false,
          });
        }
        
        onUpdate(response.data.data);
        toast.success('Timer paused');
      }
    } catch (error) {
      toast.error('Failed to pause timer');
      console.error('Error pausing timer:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle stop timer
   */
  const handleStop = async () => {
    try {
      setIsLoading(true);
      const response = await taskApi.stopTimer(taskId);
      
      if (response.data.success) {
        setIsRunning(false);
        setCurrentTime(0);
        saveLocalTimerState(null);
        
        onUpdate(response.data.data);
        toast.success('Timer stopped');
      }
    } catch (error) {
      toast.error('Failed to stop timer');
      console.error('Error stopping timer:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const totalTime = calculateTotalTime(timers);

  return (
    <div className="task-timer">
      {/* Current Timer Display */}
      <div className={`timer-display ${isRunning ? 'running' : ''}`}>
        {formatTime(currentTime)}
      </div>

      {/* Timer Controls */}
      <div className="timer-controls">
        {!isRunning ? (
          <PermissionButton
            permission="task.timer"
            onClick={handleStart}
            className="timer-btn start"
            disabled={isLoading}
            aria-label="Start timer"
            fallback="disable"
          >
            <Play size={20} />
          </PermissionButton>
        ) : (
          <PermissionButton
            permission="task.timer"
            onClick={handlePause}
            className="timer-btn pause"
            disabled={isLoading}
            aria-label="Pause timer"
            fallback="disable"
          >
            <Pause size={20} />
          </PermissionButton>
        )}

        <PermissionButton
          permission="task.timer"
          onClick={handleStop}
          className="timer-btn stop"
          disabled={isLoading || (!isRunning && currentTime === 0)}
          aria-label="Stop timer"
          fallback="disable"
        >
          <Square size={20} />
        </PermissionButton>
      </div>

      {/* Total Time History */}
      {totalTime > 0 && (
        <div className="timer-history">
          <div className="history-title">Total Time Logged</div>
          <div className="history-total">{formatTime(totalTime)}</div>
        </div>
      )}
    </div>
  );
};

export default TaskTimer;
