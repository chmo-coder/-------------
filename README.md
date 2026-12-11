import { useState } from 'react';
import {
  Activity, ArrowUpRight, Box, ChevronDown, CircleDot, Clock3, Crosshair,
  Eye, Flame, Layers3, LocateFixed, Map as MapIcon, Menu, Navigation, Radio,
  Route, Shield, Target, Users, Wifi, X, Zap,
} from 'lucide-react';

const overviewImage = '/images.jpg';
const siteImage = '/кс2..jpg';

type Zone = {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  tone: 'amber' | 'blue' | 'red' | 'green';
  detail: string;
};

const zones: Zone[] = [
  { id: 'tspawn', label: 'T Spawn', sublabel: 'Entry route', x: 16, y: 74, tone: 'amber', detail: 'Fast split through Palace or A Ramp.' },
  { id: 'palace', label: 'Palace', sublabel: 'Upper access', x: 27, y: 30, tone: 'amber', detail: 'High-ground approach onto A site.' },
  { id: 'aramp', label: 'A Ramp', sublabel: 'Primary lane', x: 42, y: 37, tone: 'red', detail: 'Long sightline. Watch stairs and firebox.' },
  { id: 'asite', label: 'A Site', sublabel: 'Bombsite A', x: 58, y: 25, tone: 'red', detail: 'Default plant beside triple boxes.' },
  { id: 'jungle', label: 'Jungle', sublabel: 'Connector', x: 66, y: 47, tone: 'blue', detail: 'Critical rotation between A and middle.' },
  { id: 'mid', label: 'Mid', sublabel: 'Control point', x: 47, y: 59, tone: 'blue', detail: 'Own window and connector for the round.' },
  { id: 'bapps', label: 'B Apps', sublabel: 'Apartment', x: 78, y: 67, tone: 'amber', detail: 'Tight entry with a short drop into site.' },
  { id: 'bsite', label: 'B Site', sublabel: 'Bombsite B', x: 73, y: 86, tone: 'red', detail: 'Bench, van and market define the hold.' },
  { id: 'ct', label: 'CT Spawn', sublabel: 'Rotation', x: 88, y: 35, tone: 'green', detail: 'Fastest retake path to A and connector.' },
];

const miniStats = [
  { label: 'Round time', value: '01:42', icon: Clock3 },
  { label: 'Active players', value: '10 / 10', icon: Users },
  { label: 'Map control', value: '64%', icon: Navigation },
];

function App() {
  const [activeNav, setActiveNav] = useState('Overview');
  const [selectedZone, setSelectedZone] = useState<Zone>(zones[3]);
  const [mapMode, setMapMode] = useState<'overview' | 'sites'>('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [alert, setAlert] = useState('');

  const triggerAlert = (): void => {
    setAlert('Live scan complete · all callouts synced');
    window.setTimeout(() => setAlert(''), 3000);
  };

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar">
        <div className="brand-lockup"><div className="brand-mark"><Crosshair size={18} strokeWidth={2.5} /></div><div><p className="eyebrow">Counter-Strike 2</p><p className="brand-name">MIRAGE<span> / FIELD OPS</span></p></div></div>
        <nav className={menuOpen ? 'main-nav open' : 'main-nav'} aria-label="Primary navigation">
          {['Overview', 'Map intel', 'Lineups', 'Loadout'].map((item: string) => <button key={item} className={activeNav === item ? 'nav-item active' : 'nav-item'} onClick={() => { setActiveNav(item); setMenuOpen(false); }}>{item}</button>)}
        </nav>
        <div className="header-actions"><span className="live-pill"><span className="live-dot" /> LIVE SESSION</span><button className="avatar-button" aria-label="Open player profile"><span>NR</span><ChevronDown size={14} /></button><button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button></div>
      </header>

      <section className="hero-grid">
        <div className="hero-copy">
          <div className="breadcrumb"><span>Season 2</span><span className="slash">/</span><span>Competitive map</span></div>
          <div className="hero-heading-row"><div><p className="section-kicker"><span className="kicker-line" /> TACTICAL OVERVIEW</p><h1>Own the <em>angle.</em></h1></div><div className="hero-index">01 <span>/ 09</span></div></div>
          <p className="hero-intro">A complete field guide to Mirage. Read the lanes, mark the sites, and make every rotation count.</p>
          <div className="hero-actions"><button className="primary-button" onClick={triggerAlert}><span className="radar-icon"><span /><span /><span /></span><span>Scan live map</span><ArrowUpRight size={16} /></button><button className="ghost-button" onClick={() => setMapMode(mapMode === 'overview' ? 'sites' : 'overview')}><Layers3 size={16} /> {mapMode === 'overview' ? 'Site layers' : 'Full overview'}</button></div>
          <div className="mini-stats">{miniStats.map(({ label, value, icon: Icon }) => <div className="mini-stat" key={label}><Icon size={15} /><div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
        </div>
        <div className="hero-visual"><div className="visual-image" style={{ backgroundImage: 'url("' + overviewImage + '")' }} /><div className="visual-wash" /><div className="image-label label-top"><span className="label-dot amber-dot" /> NEON DISTRICT <b>•</b> 35°C</div><div className="image-label label-bottom"><span>de_mirage</span><b>CS2 / 2026</b></div><div className="visual-coordinate">31° 15' N &nbsp;·&nbsp; 29° 58' E</div><div className="crosshair-large"><span /><span /></div></div>
      </section>

      <section className="workspace">
        <div className="map-column">
          <div className="panel-heading"><div><p className="section-kicker"><span className="kicker-line" /> LIVE MAP</p><h2>Mirage <span>tactical grid</span></h2></div><div className="map-toolbar"><button className={mapMode === 'overview' ? 'tool-button selected' : 'tool-button'} onClick={() => setMapMode('overview')}><MapIcon size={15} /> Overview</button><button className={mapMode === 'sites' ? 'tool-button selected' : 'tool-button'} onClick={() => setMapMode('sites')}><Target size={15} /> Sites</button></div></div>
          <div className="map-board"><div className="map-grid-lines" /><div className="map-sun" /><div className="map-road road-a" /><div className="map-road road-b" /><div className="map-road road-c" /><div className="map-road road-d" /><div className="map-block block-one" /><div className="map-block block-two" /><div className="map-block block-three" /><div className="map-block block-four" /><div className="map-block block-five" /><div className="map-building blue-building"><div /><div /><div /></div><div className="map-building tan-building"><div /><div /><div /><div /></div><div className="map-stairs stairs-one"><i /><i /><i /><i /><i /><i /></div><div className="map-stairs stairs-two"><i /><i /><i /><i /></div><div className="crate-stack"><span /><span /><span /><span /></div><div className="barrel-cluster"><span /><span /><span /></div><div className="palm palm-one"><i /><b /><b /><b /><b /></div><div className="palm palm-two"><i /><b /><b /><b /><b /></div><div className="map-tag tag-a">A</div><div className="map-tag tag-b">B</div>
            {zones.map((zone: Zone) => <button key={zone.id} className={selectedZone.id === zone.id ? 'zone-marker active ' + zone.tone : 'zone-marker ' + zone.tone} style={{ left: zone.x + '%', top: zone.y + '%' }} onClick={() => setSelectedZone(zone)}><span className="zone-pulse" /><span className="zone-pin"><CircleDot size={12} /></span><span className="zone-name">{zone.label}</span></button>)}
            <div className="map-compass"><Navigation size={15} /><span>N</span></div><div className="map-scale"><span /> 0 <b>25m</b> 50m</div>{mapMode === 'sites' && <div className="map-mode-note"><Target size={15} /> Site layer active</div>}
          </div>
          <div className="map-caption"><div><span className="status-dot" /><strong>Map intel updated</strong><span> 12 seconds ago</span></div><button onClick={triggerAlert}><LocateFixed size={14} /> Recenter field</button></div>
        </div>

        <aside className="intel-column">
          <div className="intel-card selected-card"><div className="card-topline"><span className="card-label">SELECTED CALLOUT</span><span className="signal"><Wifi size={12} /> 98%</span></div><div className="selected-title"><div className={'zone-symbol ' + selectedZone.tone}><CircleDot size={21} /></div><div><h3>{selectedZone.label}</h3><p>{selectedZone.sublabel}</p></div></div><p className="selected-detail">{selectedZone.detail}</p><div className="card-image" style={{ backgroundImage: 'url("' + siteImage + '")' }}><div className="card-image-overlay" /><span><Eye size={13} /> VISUAL REFERENCE</span></div><button className="full-button" onClick={triggerAlert}>Open callout details <ArrowUpRight size={15} /></button></div>
          <div className="intel-card route-card"><div className="card-topline"><span className="card-label">ROUND READ</span><span className="round-badge">ROUND 07</span></div><div className="route-title"><Route size={17} /><span>Recommended route</span></div><div className="route-path"><div className="route-step"><span className="route-number">01</span><div><strong>Mid control</strong><small>Take window peek</small></div></div><div className="route-connector" /><div className="route-step"><span className="route-number">02</span><div><strong>Connector</strong><small>Clear jungle angle</small></div></div><div className="route-connector" /><div className="route-step"><span className="route-number">03</span><div><strong>A site</strong><small>Plant default</small></div></div></div><div className="route-footer"><span><Flame size={14} /> 72% success rate</span><span>5 rounds</span></div></div>
          <div className="intel-card roster-card"><div className="card-topline"><span className="card-label">FIELD ROSTER</span><button className="more-button">•••</button></div><div className="roster-row"><span className="player-avatar avatar-amber">NR</span><div><strong>Nero<span> · T</span></strong><small>Entry / A ramp</small></div><span className="player-status online" /></div><div className="roster-row"><span className="player-avatar avatar-blue">KV</span><div><strong>Kova<span> · CT</span></strong><small>Anchor / B site</small></div><span className="player-status online" /></div><div className="roster-row"><span className="player-avatar avatar-red">AX</span><div><strong>Axel<span> · T</span></strong><small>Lurker / Palace</small></div><span className="player-status away" /></div></div>
        </aside>
      </section>

      <section className="lower-strip"><div className="lower-title"><p className="section-kicker"><span className="kicker-line" /> FIELD NOTES</p><h2>Read the room.</h2><p>Everything you need before the first step.</p></div><div className="note-card"><div className="note-icon orange"><Box size={17} /></div><div><span>OBJECTIVE</span><strong>Box logic</strong><p>Triple stack gives A site its safest plant.</p></div><ArrowUpRight size={15} /></div><div className="note-card"><div className="note-icon blue"><Shield size={17} /></div><div><span>DEFENSE</span><strong>Hold the cross</strong><p>Keep a player watching connector.</p></div><ArrowUpRight size={15} /></div><div className="note-card"><div className="note-icon green"><Zap size={17} /></div><div><span>MOVEMENT</span><strong>Fast rotations</strong><p>Short path from CT to both sites.</p></div><ArrowUpRight size={15} /></div></section>
      <footer className="footer"><span>© 2026 FIELD OPS / MIRAGE ARCHIVE</span><span><Activity size={13} /> SYSTEMS NOMINAL</span><span>NO COMPROMISE, JUST CLARITY.</span></footer>{alert && <div className="toast"><span className="toast-icon"><Radio size={15} /></span>{alert}</div>}
    </main>
  );
}

export default App;
