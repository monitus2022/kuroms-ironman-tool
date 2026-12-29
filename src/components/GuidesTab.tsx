interface GuidesTabProps {
  onOpenIronmanGuide: () => void;
  onOpenMathDocs: () => void;
}

export function GuidesTab({
  onOpenIronmanGuide,
  onOpenMathDocs,
}: GuidesTabProps) {
  const articles = [
    {
      id: 'ironman-guide',
      title: 'Ironman Guide',
      description:
        'Should you play Ironman? Compare regular and Ironman play, pros and cons, who it is for, and job suggestions.',
      actionLabel: 'Read Ironman Guide',
      onOpen: onOpenIronmanGuide,
    },
    {
      id: 'math-docs',
      title: 'How the math works',
      description:
        'Formulas and assumptions behind range, damage, skills, farming, DPM, and gear progression.',
      actionLabel: 'Open How the math works',
      onOpen: onOpenMathDocs,
    },
  ];

  return (
    <section className="card guides-hub-card" aria-labelledby="guides-hub-title">
      <div className="card-header">
        <div className="card-title">
          <h2 id="guides-hub-title">Guides</h2>
        </div>
        <span className="badge">{articles.length} articles</span>
      </div>
      <p className="guides-hub-intro">
        Articles and references. Need a quick walkthrough? Use{' '}
        <strong>Quick Start</strong> in the header.
      </p>
      <div className="guide-grid">
        {articles.map((article) => (
          <section className="guide-card guide-card-action" key={article.id}>
            <div className="guide-card-heading">
              <h3>{article.title}</h3>
              <span className="guide-card-open" aria-hidden="true">
                Read →
              </span>
            </div>
            <p className="guides-article-description">{article.description}</p>
            <button
              type="button"
              className="guide-card-hit"
              aria-label={article.actionLabel}
              onClick={article.onOpen}
            />
          </section>
        ))}
      </div>
    </section>
  );
}
