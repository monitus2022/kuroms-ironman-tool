import type { TabKey } from '../domain/types';
import type { SiteMode } from '../siteMode';

export function NotFoundPage({
  mode,
  path,
  onNavigate,
  onSwitchMode,
}: {
  mode: SiteMode;
  path: string;
  onNavigate: (tab: TabKey) => void;
  onSwitchMode: (mode: SiteMode) => void;
}) {
  return (
    <section className="card not-found-card" aria-labelledby="not-found-title">
      <div className="card-header">
        <div className="card-title">
          <h2 id="not-found-title">Page not found</h2>
        </div>
        <span className="badge">404</span>
      </div>
      <p className="not-found-path">
        The page <code>{path}</code> does not exist.
      </p>
      <div className="not-found-actions">
        <button
          type="button"
          className="json-button"
          onClick={() => onNavigate('scs')}
        >
          Go to SCS Optimizer
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => onSwitchMode('ironman')}
        >
          Ironman
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => onSwitchMode('regular')}
        >
          Regular
        </button>
      </div>
      <p className="field-note">
        Current mode: {mode === 'regular' ? 'Regular' : 'Ironman'}. Use the
        navigation above to open an available tool.
      </p>
    </section>
  );
}
