import { useTheme } from './ThemeProvider';
const themes = [['pastel', 'Dreamy Pastel', '🌸'], ['galaxy', 'Midnight Galaxy', '🌙'], ['vintage', 'Vintage Memories', '📜']] as const;
export default function ThemePicker() {
  const { theme, setTheme } = useTheme();
  return <div className="dots" role="group" aria-label="Theme">{themes.map(([id, name, icon]) =>
    <button key={id} className={`dot ${id} ${theme === id ? 'on' : ''}`} onClick={() => setTheme(id)} title={name} aria-label={name} aria-pressed={theme === id}>{icon}</button>)}</div>;
}
