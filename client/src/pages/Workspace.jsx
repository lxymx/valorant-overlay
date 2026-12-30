import { useState } from 'react';

const OVERLAYS = [
  {
    key: 'agent-select',
    title: 'Agent Select',
    overlayPath: '/overlay/agent-select',
    controlPath: '/control/agent-select',
    previewImage: '/assets/previews/Screenshot 2026-12-27 154328.png',
  },
  {
    key: 'team-breakdown',
    title: 'Breakdown',
    overlayPath: '/overlay/team-breakdown',
    controlPath: '/control/breakdown',
    previewImage: '/assets/previews/Screenshot 2026-12-27 154341.png',
  },
  {
    key: 'map-pick',
    title: 'Map Pick',
    overlayPath: '/overlay/map-pick',
    controlPath: '/control/map-pick',
    previewImage: '/assets/previews/Screenshot 2026-12-27 154348.png',
  },
  {
    key: 'map-ban',
    title: 'Map Ban',
    overlayPath: '/overlay/mapban',
    controlPath: '/control/mapban',
    previewImage: '/assets/previews/map-ban.png',
    showInControl: false,
  },
  {
    key: 'skirmish',
    title: 'Skirmish',
    overlayPath: '/overlay/skirmish',
    controlPath: '/control/skirmish',
    previewImage: '/assets/previews/Screenshot%202026-12-30%20183529.png',
  },
];

function OverlayThumb({ src, title }) {
  return (
    <img
      className="hub-preview-img"
      src={src}
      alt={`${title} preview`}
      style={{ width: '100%', height: '100%', aspectRatio: '16 / 9', objectFit: 'cover', objectPosition: 'center' }}
      onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
    />
  );
}

const OVERLAY_OVERLAYS = [
  {
    key: 'agent-select',
    title: 'Agent Select',
    overlayPath: '/overlay/agent-select',
    previewImage: '/assets/previews/Screenshot 2026-12-27 154416.png',
  },
  {
    key: 'team-breakdown',
    title: 'Team Breakdown',
    overlayPath: '/overlay/team-breakdown',
    previewImage: '/assets/previews/Screenshot 2026-12-27 154437.png',
  },
  {
    key: 'map-breakdown',
    title: 'Map Breakdown',
    overlayPath: '/overlay/map-breakdown',
    previewImage: '/assets/previews/Screenshot 2026-12-27 154459.png',
  },
  {
    key: 'map-pick',
    title: 'Map Pick',
    overlayPath: '/overlay/map-pick',
    previewImage: '/assets/previews/Screenshot 2026-12-27 154537.png',
  },
  {
    key: 'map-ban',
    title: 'Map Ban',
    overlayPath: '/overlay/mapban',
    previewImage: '/assets/previews/map-ban.png',
  },
  {
    key: 'skirmish',
    title: 'Skirmish',
    overlayPath: '/overlay/skirmish',
    previewImage: '/assets/previews/Screenshot%202026-12-30%2018-34-58.png',
  },
  {
    key: 'skirmish-cleanfeed',
    title: 'Skirmish Clean Feed',
    overlayPath: '/overlay/skirmish/cleanfeed',
    previewImage: '/assets/previews/Screenshot%202026-12-30%2018-35-09.png',
  },
];

export default function Workspace({ view = 'control' }) {
  const [copied, setCopied] = useState('');
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const isOverlayView = view === 'overlay';
  const items = isOverlayView ? OVERLAY_OVERLAYS : OVERLAYS.filter((item) => item.showInControl !== false);

  const copyLink = async (item) => {
    const url = `${origin}${item.overlayPath}`;
    setCopied(item.key);
    setTimeout(() => setCopied(''), 1500);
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
  };

  return (
    <div className="hub">
      <div className="hub-head">
        <h2 className="hub-title">{isOverlayView ? 'Overlay' : 'Control'}</h2>
      </div>

      <div className="hub-list">
        {items.map((item) => (
          <article className="hub-card" key={item.key}>
            <OverlayThumb src={item.previewImage} title={item.title} />
            <div className="hub-card-bottom">
              <h3 className="hub-card-title">{item.title}</h3>
              <div className="hub-actions">
                {isOverlayView ? (
                  <button
                    type="button"
                    className={`hub-btn hub-btn-copy ${copied === item.key ? 'is-copied' : ''}`}
                    onClick={() => copyLink(item)}
                  >
                    {copied === item.key ? 'Copied!' : 'Copy Link'}
                  </button>
                ) : (
                  <a className="hub-btn hub-btn-open" href={item.controlPath}>
                    Open Link
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
