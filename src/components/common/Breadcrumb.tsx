/**
 * Breadcrumb Component
 * 
 * Professional breadcrumb navigation for enterprise SaaS
 * Shows hierarchical navigation path: Home / Parent / Current
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
    label: string;
    path?: string; // undefined = current page (not clickable)
    icon?: React.ReactNode;
}

export interface BreadcrumbProps {
    items: BreadcrumbItem[];
    className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = '' }) => {
    if (!items || items.length === 0) return null;

    return (
        <nav className={`breadcrumb ${className}`} aria-label="Breadcrumb">
            <ol className="breadcrumb-list">
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;
                    const isFirst = index === 0;

                    return (
                        <li key={index} className="breadcrumb-item">
                            {item.path && !isLast ? (
                                <Link to={item.path} className="breadcrumb-link">
                                    {isFirst && item.icon ? item.icon : null}
                                    {isFirst && !item.icon ? <Home size={14} /> : null}
                                    <span>{item.label}</span>
                                </Link>
                            ) : (
                                <span className={`breadcrumb-text ${isLast ? 'active' : ''}`}>
                                    {isFirst && item.icon ? item.icon : null}
                                    {isFirst && !item.icon ? <Home size={14} /> : null}
                                    <span>{item.label}</span>
                                </span>
                            )}

                            {!isLast && (
                                <ChevronRight size={14} className="breadcrumb-separator" />
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export default Breadcrumb;
