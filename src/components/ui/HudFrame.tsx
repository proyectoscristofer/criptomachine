import React from 'react';
import './HudFrame.css';

export type HudFrameVariant = 'bar' | 'panel' | 'chip' | 'nav' | 'inline';
export type HudFrameAccent = 'cyan' | 'purple' | 'amber' | 'green';

export interface HudFrameProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  variant?: HudFrameVariant;
  accent?: HudFrameAccent;
  surfaceClassName?: string;
  as?: keyof React.JSX.IntrinsicElements;
  decor?: boolean;
}

export const HudFrame: React.FC<HudFrameProps> = ({
  children,
  variant = 'panel',
  accent = 'cyan',
  className = '',
  surfaceClassName = '',
  as: Tag = 'div',
  decor = true,
  ...rest
}) => {
  const showHatch = decor && variant === 'bar';
  const showRail = decor && variant === 'panel';
  const showDots = decor && (variant === 'bar' || variant === 'panel');
  const Component = Tag as React.ElementType;

  return (
    <Component
      {...rest}
      className={`mcm-hud-frame mcm-hud-frame--${variant} mcm-hud-frame--${accent} ${className ?? ''}`.trim()}
    >
      {decor && (
        <>
          <span className="mcm-hud-frame__corner mcm-hud-frame__corner--tl" aria-hidden />
          <span className="mcm-hud-frame__corner mcm-hud-frame__corner--br" aria-hidden />
          {showHatch && <span className="mcm-hud-frame__hatch" aria-hidden />}
          {showRail && <span className="mcm-hud-frame__rail" aria-hidden />}
          {showDots && <span className="mcm-hud-frame__dot mcm-hud-frame__dot--tr" aria-hidden />}
        </>
      )}
      <div className={`mcm-hud-frame__surface ${surfaceClassName}`.trim()}>{children}</div>
    </Component>
  );
};

export const DashHudOverlay: React.FC = () => (
  <div className="mcm-dash-hud-overlay" aria-hidden>
    <span className="mcm-dash-hud-overlay__bracket mcm-dash-hud-overlay__bracket--tl" />
    <span className="mcm-dash-hud-overlay__bracket mcm-dash-hud-overlay__bracket--tr" />
    <span className="mcm-dash-hud-overlay__bracket mcm-dash-hud-overlay__bracket--bl" />
    <span className="mcm-dash-hud-overlay__bracket mcm-dash-hud-overlay__bracket--br" />
  </div>
);
