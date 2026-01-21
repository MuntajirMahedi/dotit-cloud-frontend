/**
 * TaskCalendar Component
 * 
 * Calendar view for tasks showing:
 * - Monthly grid layout
 * - Tasks as colored events based on due date
 * - Status color coding
 * - Month/Year navigation
 */

import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, addMonths, subMonths } from 'date-fns';
import { Button } from '@/components/common';
import type { Task } from '@/types/api.types';

export interface TaskCalendarProps {
    tasks: Task[];
    onTaskClick: (task: Task) => void;
    isLoading?: boolean;
}

export const TaskCalendar: React.FC<TaskCalendarProps> = ({
    tasks,
    onTaskClick,
    isLoading = false,
}) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());

    // Get all days in current month with padding for grid
    const calendarDays = useMemo(() => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(currentMonth);
        const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

        // Add padding days from previous month
        const startDay = monthStart.getDay(); // 0 = Sunday
        const paddingDays = Array(startDay).fill(null);

        return [...paddingDays, ...days];
    }, [currentMonth]);

    // Group tasks by date
    const tasksByDate = useMemo(() => {
        const grouped = new Map<string, Task[]>();

        tasks.forEach((task) => {
            if (!task.dueDate) return;

            const dateKey = format(new Date(task.dueDate), 'yyyy-MM-dd');
            if (!grouped.has(dateKey)) {
                grouped.set(dateKey, []);
            }
            grouped.get(dateKey)!.push(task);
        });

        return grouped;
    }, [tasks]);

    // Get tasks for a specific day
    const getTasksForDay = (day: Date | null): Task[] => {
        if (!day) return [];
        const dateKey = format(day, 'yyyy-MM-dd');
        return tasksByDate.get(dateKey) || [];
    };

    // Navigation handlers
    const goToPreviousMonth = () => {
        setCurrentMonth(prev => subMonths(prev, 1));
    };

    const goToNextMonth = () => {
        setCurrentMonth(prev => addMonths(prev, 1));
    };

    const goToToday = () => {
        setCurrentMonth(new Date());
    };

    // Get status color class
    const getStatusColor = (status: string): string => {
        const colors: Record<string, string> = {
            todo: 'status-todo',
            in_progress: 'status-in-progress',
            review: 'status-review',
            completed: 'status-completed',
        };
        return colors[status] || 'status-todo';
    };

    if (isLoading) {
        return (
            <div className="calendar-loading">
                <div className="loading-spinner" />
                <p>Loading calendar...</p>
            </div>
        );
    }

    return (
        <div className="task-calendar">
            {/* Calendar Header */}
            <div className="calendar-header">
                <div className="calendar-nav">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={goToPreviousMonth}
                        leftIcon={<ChevronLeft size={16} />}
                        aria-label="Previous month"
                    />
                    <h2 className="calendar-title">
                        {format(currentMonth, 'MMMM yyyy')}
                    </h2>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={goToNextMonth}
                        leftIcon={<ChevronRight size={16} />}
                        aria-label="Next month"
                    />
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={goToToday}
                >
                    Today
                </Button>
            </div>

            {/* Calendar Grid */}
            <div className="calendar-grid">
                {/* Weekday Headers */}
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="calendar-weekday">
                        {day}
                    </div>
                ))}

                {/* Calendar Days */}
                {calendarDays.map((day, index) => {
                    if (!day) {
                        return <div key={`empty-${index}`} className="calendar-day empty" />;
                    }

                    const dayTasks = getTasksForDay(day);
                    const isCurrentMonth = isSameMonth(day, currentMonth);
                    const isTodayDate = isToday(day);

                    return (
                        <div
                            key={format(day, 'yyyy-MM-dd')}
                            className={`calendar-day ${!isCurrentMonth ? 'other-month' : ''} ${isTodayDate ? 'today' : ''}`}
                        >
                            <div className="day-number">{format(day, 'd')}</div>

                            <div className="day-tasks">
                                {dayTasks.slice(0, 3).map((task) => (
                                    <div
                                        key={task._id}
                                        className={`task-event ${getStatusColor(task.status)}`}
                                        onClick={() => onTaskClick(task)}
                                        title={task.title}
                                    >
                                        <span className="task-event-title">{task.title}</span>
                                        {task.priority && (
                                            <span className={`task-event-priority priority-${task.priority}`} />
                                        )}
                                    </div>
                                ))}
                                {dayTasks.length > 3 && (
                                    <div className="task-more">
                                        +{dayTasks.length - 3} more
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default TaskCalendar;
