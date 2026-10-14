import React from 'react';
import { TableShape } from '../../types/floorplan';

interface IconProps {
  className?: string;
}

export const RoundTableIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {/* Table circle */}
    <circle cx="12" cy="12" r="5.5" />
    {/* 4 surrounding chairs */}
    <circle cx="12" cy="3.5" r="1.5" />
    <circle cx="12" cy="20.5" r="1.5" />
    <circle cx="3.5" cy="12" r="1.5" />
    <circle cx="20.5" cy="12" r="1.5" />
  </svg>
);

export const SquareTableIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {/* Square table */}
    <rect x="7" y="7" width="10" height="10" rx="1.5" />
    {/* 2 chairs (top & bottom) */}
    <rect x="9" y="3" width="6" height="2" rx="1" />
    <rect x="9" y="19" width="6" height="2" rx="1" />
  </svg>
);

export const RectTableIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {/* Rectangular table */}
    <rect x="4" y="7" width="16" height="10" rx="1.5" />
    {/* 4 chairs */}
    <rect x="6" y="3" width="4.5" height="2" rx="1" />
    <rect x="13.5" y="3" width="4.5" height="2" rx="1" />
    <rect x="6" y="19" width="4.5" height="2" rx="1" />
    <rect x="13.5" y="19" width="4.5" height="2" rx="1" />
  </svg>
);

export const BoothTableIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {/* U-Shaped Booth Banquette */}
    <path d="M4 19V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13" />
    {/* Interior table */}
    <rect x="8" y="8" width="8" height="7" rx="1.5" />
    <line x1="4" y1="19" x2="20" y2="19" strokeDasharray="2 2" />
  </svg>
);

export const BarStoolIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    {/* Round cushion seat */}
    <ellipse cx="12" cy="6" rx="5.5" ry="2.5" />
    {/* Splayed high legs */}
    <line x1="8" y1="8" x2="6" y2="21" />
    <line x1="16" y1="8" x2="18" y2="21" />
    {/* Center brace */}
    <line x1="12" y1="8.5" x2="12" y2="21" />
    {/* Footrest rung */}
    <line x1="6.8" y1="15" x2="17.2" y2="15" />
  </svg>
);

export const TableShapeIcon: React.FC<{ shape: TableShape; className?: string }> = ({
  shape,
  className = 'w-5 h-5',
}) => {
  switch (shape) {
    case 'round':
      return <RoundTableIcon className={className} />;
    case 'square':
      return <SquareTableIcon className={className} />;
    case 'rect':
      return <RectTableIcon className={className} />;
    case 'booth':
      return <BoothTableIcon className={className} />;
    case 'bar_stool':
      return <BarStoolIcon className={className} />;
    default:
      return <SquareTableIcon className={className} />;
  }
};
