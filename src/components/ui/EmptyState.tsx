import React from 'react';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => (
  <div className="mcm-glass rounded-2xl p-12 text-center">
    <div className="text-6xl mb-4 animate-mcm-float">{icon}</div>
    <h3 className="font-display text-lg font-bold text-white mb-2">{title}</h3>
    <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">{description}</p>
    {action}
  </div>
);
