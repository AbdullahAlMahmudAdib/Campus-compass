import { cn } from '@/lib/utils';

interface ProgressBarProps {
  value: number;
  max?: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ProgressBar = ({ value, max = 100, showLabel = true, size = 'md', className }: ProgressBarProps) => {
  const safeValue = Number.isFinite(value) ? value : 0;
  const percentage = Math.min(Math.max(Math.round((safeValue / max) * 100), 0), 100);
  
  const heights = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm text-muted-foreground">Progress</span>
          <span className="text-sm font-medium text-foreground">{percentage}%</span>
        </div>
      )}
      <div className={cn(`progress-bar ${heights[size]}`, className)}>
        <div 
          className="progress-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
