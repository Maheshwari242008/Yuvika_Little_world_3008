import { useTheme } from './ThemeProvider';
import { themeIcons } from './themeIcons';

// x %, y %, size px, duration s, delay s
const spots = [
  [6, 14, 34, 13, 0], [92, 10, 40, 16, -3], [14, 42, 26, 11, -5], [88, 38, 30, 15, -2],
  [4, 68, 44, 18, -7], [94, 64, 28, 12, -4], [22, 86, 36, 14, -6], [78, 90, 42, 17, -1],
  [50, 6, 24, 12, -8], [36, 58, 22, 10, -9], [66, 52, 24, 13, -10], [48, 94, 30, 15, -11],
] as const;

export default function FloatingIcons() {
  const { theme } = useTheme();
  const icons = themeIcons[theme];
  return (
    <div className="floaters" aria-hidden="true">
      {spots.map(([x, y, s, d, delay], i) => (
        <span key={`${theme}-${i}`} className={`floater f${i}`}
          style={{ left: `${x}%`, top: `${y}%`, fontSize: s, animationDuration: `${d}s`, animationDelay: `${delay}s` }}>
          <i style={{ animationDuration: `${d * 0.8}s`, animationDelay: `${delay}s` }}>{icons[i % icons.length]}</i>
        </span>
      ))}
    </div>
  );
}
