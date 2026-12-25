import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, VolumeX } from 'lucide-react';
import { toast } from 'sonner';

// Put your song in the /public folder with this name:
const MUSIC_SRC = '/music.mp3';
const KEY = 'yuvika-music';

export default function MusicPlayer() {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [missing, setMissing] = useState(false);

  const tryPlay = useCallback(async () => {
    const a = ref.current;
    if (!a) return false;
    try { await a.play(); setPlaying(true); return true; } catch { return false; }
  }, []);

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    a.volume = 0.45;
    const wantsOff = () => { try { return localStorage.getItem(KEY) === 'off'; } catch { return false; } };
    if (!wantsOff()) tryPlay();
    // Browsers block autoplay, so start on the first tap/click/key.
    const start = () => { if (!wantsOff() && a.paused) tryPlay(); };
    const evs = ['pointerdown', 'keydown', 'touchstart'] as const;
    evs.forEach(e => window.addEventListener(e, start, { once: true }));
    return () => evs.forEach(e => window.removeEventListener(e, start));
  }, [tryPlay]);

  const toggle = async () => {
    const a = ref.current;
    if (!a) return;
    if (missing) { toast.info('Add your song as public/music.mp3 to enable music.'); return; }
    if (playing) { a.pause(); setPlaying(false); try { localStorage.setItem(KEY, 'off'); } catch { /* ignore */ } }
    else { try { localStorage.setItem(KEY, 'on'); } catch { /* ignore */ } await tryPlay(); }
  };

  return (
    <>
      <audio ref={ref} src={MUSIC_SRC} loop preload="auto" onError={() => setMissing(true)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
      <button className={`music-btn ${playing ? 'on' : ''} ${missing ? 'missing' : ''}`} onClick={toggle}
        aria-label={playing ? 'Pause music' : 'Play music'} title={playing ? 'Pause music' : 'Play music'}>
        {playing ? <span className="eq" aria-hidden="true"><i /><i /><i /><i /></span> : missing ? <VolumeX size={26} /> : <Music size={26} />}
        <span className="music-label">{playing ? 'Music on' : 'Play music'}</span>
      </button>
    </>
  );
}
