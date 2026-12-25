import { useState } from 'react';

const OVERLAYS = [
  {
    key: 'agent-select',
    title: 'Agent Select',
    overlayPath: '/overlay/agent-select',
    controlPath: '/control/agent-select',
    previewImage: '/assets/previews/agent-select.png',
  },
  {
    key: 'team-breakdown',
    title: 'Team Breakdown',
    overlayPath: '/overlay/team-breakdown',
    controlPath: '/control/breakdown',
    previewImage: '/assets/previews/team-breakdown.png',
  },
  {
    key: 'map-pick',
    title: 'Map Pick',
    overlayPath: '/overlay/map-pick',
    controlPath: '/control/map-pick',
    previewImage: '/assets/previews/map-pick.png',
  },
];

function OverlayThumb({ src, title }) {
  return (
    <img
      className="hub-preview-img"
      src={src}
      alt={`${title} preview`}
      onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
    />
  );
}

export default function Workspace() {
  const [copied, setCopied] = useState('');
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const copyLink = async (item) => {
    const url = `${origin}${item.overlayPath}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopied(item.key);
    setTimeout(() => setCopied(''), 1500);
  };

  return (
    <div className="hub">
      <div className="hub-head">
        <h2 className="hub-title">Overlays</h2>
      </div>

      <div className="hub-list">
        {OVERLAYS.map((item) => (
          <article className="hub-card" key={item.key}>
            <OverlayThumb src={item.previewImage} title={item.title} />
            <div className="hub-card-bottom">
              <h3 className="hub-card-title">{item.title}</h3>
              <div className="hub-actions">
                <button
                  type="button"
                  className={`hub-btn hub-btn-copy ${copied === item.key ? 'is-copied' : ''}`}
                  onClick={() => copyLink(item)}
                >
                  {copied === item.key ? 'Copied!' : 'Copy Link'}
                </button>
                <a className="hub-btn hub-btn-open" href={item.controlPath}>
                  Open Link
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
