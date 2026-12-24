import React from 'react';

export interface Step {
  id: string;
  name: string;
  role: string;
  targetDays: number;
  openCount: number;
  overdueCount: number;
}

interface ProcessLaneProps {
  steps: Step[];
  categoryName: string;
}

/**
 * Horizontal process lane showing workflow steps
 * Each step shows open/overdue counts and highlights bottleneck (most overdue)
 * Responsive: scrolls horizontally on mobile
 */
export default function ProcessLane({ steps, categoryName }: ProcessLaneProps): JSX.Element {
  const maxOverdue = Math.max(...steps.map((s) => s.overdueCount), 0);
  const bottleneck = steps.find((s) => s.overdueCount === maxOverdue && maxOverdue > 0);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 overflow-hidden">
      <h2 className="text-sm font-semibold text-gray-700 mb-3">
        {categoryName} - Process Steps
      </h2>

      {/* Steps container - horizontal scroll on mobile */}
      <div className="overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 md:gap-0 pb-2">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={`
                flex-1 min-w-max md:min-w-0 p-3 border-l-4
                ${index === 0 ? 'rounded-l-lg' : ''}
                ${index === steps.length - 1 ? 'rounded-r-lg' : ''}
                ${step === bottleneck ? 'border-status-red bg-red-50' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}
                transition-colors
              `}
              role="region"
              aria-label={`Step: ${step.name}, Role: ${step.role}, Open: ${step.openCount}, Overdue: ${step.overdueCount}`}
            >
              {/* Step heading */}
              <div className="text-xs font-bold text-gray-900 leading-tight mb-2">
                {step.name}
              </div>

              {/* Role */}
              <div className="text-xs text-gray-600 font-medium mb-2">{step.role}</div>

              {/* Open count */}
              <div className="text-lg font-black text-gray-900 mb-1">{step.openCount}</div>

              {/* Target */}
              <div className="text-xs text-gray-500 mb-2">{step.targetDays}d target</div>

              {/* Overdue indicator */}
              {step.overdueCount > 0 && (
                <div className="text-xs font-bold text-status-red bg-red-100 px-2 py-1 rounded">
                  {step.overdueCount} 🔴 overdue
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-200">
        {bottleneck && (
          <div>
            <span className="font-semibold">Bottleneck:</span> {bottleneck.name} has{' '}
            <strong className="text-status-red">{bottleneck.overdueCount}</strong> overdue cases
          </div>
        )}
      </div>
    </div>
  );
}
