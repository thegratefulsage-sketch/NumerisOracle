import { StyleSheet, Dimensions } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';

const { width: W, height: H } = Dimensions.get('window');

// Matches Android body::before exactly:
// radial-gradient(ellipse at 15% 40%, rgba(232,191,58,0.18) 0%, transparent 45%)
// radial-gradient(ellipse at 85% 20%, rgba(232,191,58,0.15) 0%, transparent 40%)
// radial-gradient(ellipse at 50% 90%, rgba(232,191,58,0.18) 0%, transparent 50%)
// radial-gradient(ellipse at 70% 60%, rgba(232,191,58,0.12) 0%, transparent 35%)

const GLOWS = [
  { id: 'g1', cx: 0.15, cy: 0.40, rx: 0.45, ry: 0.30, opacity: 0.18 },
  { id: 'g2', cx: 0.85, cy: 0.20, rx: 0.40, ry: 0.27, opacity: 0.15 },
  { id: 'g3', cx: 0.50, cy: 0.90, rx: 0.50, ry: 0.33, opacity: 0.18 },
  { id: 'g4', cx: 0.70, cy: 0.60, rx: 0.35, ry: 0.23, opacity: 0.12 },
];

export default function ShimmerBackground() {
  return (
    <Svg
      width={W}
      height={H}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    >
      <Defs>
        {GLOWS.map(g => (
          <RadialGradient
            key={g.id}
            id={g.id}
            cx="50%" cy="50%" r="50%"
            fx="50%" fy="50%"
          >
            <Stop offset="0%" stopColor="#e8bf3a" stopOpacity={g.opacity} />
            <Stop offset="100%" stopColor="#e8bf3a" stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>

      {GLOWS.map(g => (
        <Ellipse
          key={g.id}
          cx={g.cx * W}
          cy={g.cy * H}
          rx={g.rx * W}
          ry={g.ry * H}
          fill={`url(#${g.id})`}
        />
      ))}
    </Svg>
  );
}
