import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Maximize2, Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { type Album, deleteAlbum, loadAlbums, niceDate } from '../lib/memories';
import Gallery, { Modal } from '../components/Gallery';
import { EventForm, Manage } from '../components/Studio';
import { useAdmin } from '../lib/useAdmin';

// Fixed 4-column winding trail: pin n always sits at the same spot, so adding never moves or overlaps old pins.
const COLS = 4, W = 250, H = 210;
const spot = (n: number) => {
  const row = Math.floor(n / COLS), c = n % COLS, col = row % 2 ? COLS - 1 - c : c;
  return { x: col * W + W / 2 + ((n * 37) % 41) - 20, y: row * H + 130 + ((n * 53) % 45) - 22 };
};

export default function Dreamland() {
  const [list, setList] = useState<Album[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [mode, setMode] = useState<'view' | 'edit' | 'add'>('view');
  const [q, setQ] = useState('');
  const admin = useAdmin();

  const load = useCallback(() => { loadAlbums('kind', ['outing'], !admin).then(setList, e => { toast.error(e.message); setList([]); }); }, [admin]);
  useEffect(load, [load]);

  const rows = Math.max(2, Math.ceil((list?.length || 0) / COLS));
  const world = { w: COLS * W, h: rows * H + 60 };
  const [view, setView] = useState({ x: 0, y: 0, w: COLS * W });
  const svg = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);

  // zoom about a screen point; view height follows the frame's shape
  const zoom = useCallback((factor: number, cx?: number, cy?: number) => setView(v => {
    const r = svg.current!.getBoundingClientRect();
    const px = cx === undefined ? 0.5 : (cx - r.left) / r.width, py = cy === undefined ? 0.5 : (cy - r.top) / r.height;
    const w = Math.min(Math.max(v.w * factor, 300), Math.max(world.w, world.h * r.width / r.height) * 1.3);
    return { w, x: v.x + (v.w - w) * px, y: v.y + (v.w - w) * py * r.height / r.width };
  }), [world.w, world.h]);
  const fit = () => {
    const r = svg.current!.getBoundingClientRect();
    const w = Math.max(world.w, world.h * r.width / r.height);
    setView({ w, x: (world.w - w) / 2, y: 0 });
  };
  useEffect(() => {
    const el = svg.current!;
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.12 : 0.89, e.clientX, e.clientY); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [zoom]);
  useEffect(() => { // start close enough to read on phones
    const w = window.innerWidth < 640 ? 560 : COLS * W;
    setView({ w, x: 0, y: 0 });
  }, []);

  function move(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const all = [...pointers.current.values()];
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    moved.current += Math.abs(next.x - prev.x) + Math.abs(next.y - prev.y);
    if (moved.current > 6) svg.current!.setPointerCapture(e.pointerId);
    if (all.length === 2) {
      const [a, b] = [...pointers.current.values()];
      const before = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y), after = Math.hypot(a.x - b.x, a.y - b.y);
      if (after) zoom(before / after, (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else {
      const scale = view.w / svg.current!.clientWidth;
      setView(v => ({ ...v, x: v.x - (next.x - prev.x) * scale, y: v.y - (next.y - prev.y) * scale }));
    }
  }
  const up = (e: React.PointerEvent) => pointers.current.delete(e.pointerId);
  const show = (id: string) => { setOpenId(id); setMode('view'); };
  const close = useCallback(() => { setOpenId(null); setMode('view'); }, []);
  const open = list?.find(a => a.id === openId);
  const ratio = svg.current ? svg.current.clientHeight / svg.current.clientWidth : 0.7;
  const trail = (list || []).map((_, n) => `${n ? 'L' : 'M'}${spot(n).x} ${spot(n).y}`).join(' ');

  return <section className="inner-page dream">
    <div className="page-heading"><h1>Yuvika’s Dreamland</h1><p className="section-lead">Every outing becomes a place on her map.</p></div>
    {admin && <button type="button" className="primary-button" onClick={() => { setOpenId(null); setMode('add'); }}><Plus size={18} /> Add outing</button>}
    <div className="map">
      <svg ref={svg} viewBox={`${view.x} ${view.y} ${view.w} ${view.w * ratio}`} preserveAspectRatio="xMinYMin meet" role="group" aria-label="Map of outings. Drag to explore."
        onPointerDown={e => { if (!pointers.current.size) moved.current = 0; pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }}
        onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
        {Array.from({ length: rows * COLS }, (_, n) => { // scenery, one island per plot
          const s = spot(n), deco = ['🌳', '🏡', '🌷', '🏰', '🌲', '🍄', '🎠', '🦋'];
          return <g key={n}>
            <ellipse className="island-side" cx={s.x} cy={s.y + 48} rx="112" ry="52" />
            <ellipse className={`island t${n % 3}`} cx={s.x} cy={s.y + 34} rx="112" ry="52" />
            <text x={s.x - 82} y={s.y + 64} fontSize="38">{deco[n % 8]}</text>
            <text x={s.x + 46} y={s.y + 68} fontSize="28">{deco[(n * 3 + 1) % 8]}</text>
            {n % 3 === 0 && <text className="cloud" x={s.x + 20} y={s.y - 78} fontSize="46">☁️</text>}
          </g>;
        })}
        <path className="trail" d={trail} />
        {list?.map((a, n) => { const s = spot(n); return <g key={a.id} transform={`translate(${s.x} ${s.y})`}>
          <g className={`pin ${q && !a.title.toLowerCase().includes(q.toLowerCase()) ? 'dim' : ''}`} tabIndex={0} role="button" aria-label={`Open ${a.title}`}
            onClick={() => moved.current <= 6 && show(a.id)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), show(a.id))}>
            <path d="M0 8C-10-8-26-20-26-40a26 26 0 1 1 52 0C26-20 10-8 0 8Z" />
            <circle cy="-40" r="19" />
            {a.photos[0] ? <image href={a.photos[0].secure_url!} x="-19" y="-59" width="38" height="38" preserveAspectRatio="xMidYMid slice" style={{ clipPath: 'circle()' }} /> : <text y="-33" textAnchor="middle" fontSize="20">✨</text>}
            <text className="label" y="32" textAnchor="middle">{a.title.length > 20 ? `${a.title.slice(0, 19)}…` : a.title}</text>
          </g>
        </g>; })}
      </svg>
      <div className="map-tools">
        <button type="button" className="round" onClick={() => zoom(0.8)} aria-label="Zoom in"><Plus size={18} /></button>
        <button type="button" className="round" onClick={() => zoom(1.25)} aria-label="Zoom out"><Minus size={18} /></button>
        <button type="button" className="round" onClick={fit} aria-label="Show whole map"><Maximize2 size={16} /></button>
      </div>
    </div>
    {!list ? <p className="loading">Drawing the map…</p> : !list.length ? <p>No outings yet. The first one will appear here as a new pin.</p> : <>
      <input className="search" placeholder="Find a place" aria-label="Find a place" value={q} onChange={e => setQ(e.target.value)} />
      <div className="chips">{list.filter(a => a.title.toLowerCase().includes(q.toLowerCase())).map(a => <button type="button" key={a.id} onClick={() => {
        const s = spot(list.indexOf(a)); const w = Math.min(view.w, 600); setView({ w, x: s.x - w / 2, y: s.y - (w * ratio) / 2 }); show(a.id);
      }}>{a.title}</button>)}</div>
    </>}
    {mode === 'add' && <Modal onClose={close}><EventForm type="outing" onSaved={load} /></Modal>}
    {open && <Modal onClose={close}>
      {mode === 'edit' ? <><EventForm type="outing" album={open} onSaved={load} /><Manage photos={open.photos} reload={load} /></> : <>
        <h2>{open.title}</h2>
        {open.event_date && <p>{niceDate(open.event_date)}</p>}
        {open.description && <p>{open.description}</p>}
        {open.photos.length ? <Gallery photos={open.photos.filter(p => p.is_published)} /> : <p>No photos for this outing yet.</p>}
      </>}
      {admin && supabase && <div className="chips">
        <button type="button" onClick={() => setMode(mode === 'edit' ? 'view' : 'edit')}><Pencil size={14} /> {mode === 'edit' ? 'Back to photos' : 'Edit outing'}</button>
        <button type="button" onClick={() => confirm(`Delete "${open.title}" and all its photos?`) && deleteAlbum(open).then(() => { toast.success('Outing deleted.'); close(); }, e => toast.error(e.message)).finally(load)}><Trash2 size={14} /> Delete outing</button>
      </div>}
    </Modal>}
  </section>;
}
