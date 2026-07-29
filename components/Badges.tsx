import React from 'react';

interface CategoryBadgeProps {
  category: string;
}

const categoryColors: Record<string, string> = {
  vegetables: 'bg-green-100 text-green-800',
  fruits: 'bg-red-100 text-red-800',
  dairy: 'bg-blue-100 text-blue-800',
  meat: 'bg-purple-100 text-purple-800',
  grains: 'bg-yellow-100 text-yellow-800',
  pantry: 'bg-orange-100 text-orange-800',
  frozen: 'bg-cyan-100 text-cyan-800',
  beverages: 'bg-indigo-100 text-indigo-800',
};

export function CategoryBadge({ category }: CategoryBadgeProps) {
  const colorClass = categoryColors[category.toLowerCase()] || 'bg-gray-100 text-gray-800';
  
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colorClass}`}>
      {category}
    </span>
  );
}

interface PriorityBadgeProps {
  priority: 'low' | 'medium' | 'high';
}

const priorityColors: Record<string, string> = {
  low: 'bg-gray-100 text-gray-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-red-100 text-red-800',
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const colorClass = priorityColors[priority];
  
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colorClass}`}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)} Priority
    </span>
  );
}
