import type { ReactNode } from 'react';
import { HelpHint } from './HelpHint';

interface ScsStepProps {
  step: number;
  title: string;
  description?: string;
  helpText?: string;
  className?: string;
  children: ReactNode;
}

export function ScsStep({
  step,
  title,
  description,
  helpText,
  className,
  children,
}: ScsStepProps) {
  return (
    <section
      className={`scs-step${className ? ` ${className}` : ''}`}
      aria-label={`Step ${step}: ${title}`}
    >
      <div className="scs-step-header">
        <span className="scs-step-index">Step {step}</span>
        <div className="scs-step-heading">
          <div className="scs-step-title-row">
            <h3>{title}</h3>
            {helpText && <HelpHint text={helpText} />}
          </div>
          {description && <p className="scs-step-description">{description}</p>}
        </div>
      </div>
      <div className="scs-step-body">{children}</div>
    </section>
  );
}
