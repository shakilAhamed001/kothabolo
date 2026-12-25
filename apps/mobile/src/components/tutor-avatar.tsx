import { useEffect, useState } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/theme';

const mouth = [
  { x: 32, y: 47, height: 6 },
  { x: 41, y: 53, height: 8.4 },
  { x: 50, y: 55, height: 10.8 },
  { x: 59, y: 53, height: 8.4 },
  { x: 68, y: 47, height: 6 },
];

/** The tutor: the same drawing as apps/web/src/components/tutor-avatar.tsx. */
export function TutorAvatar({ size, speaking = false }: { size: number; speaking?: boolean }) {
  // The phone's voice reports no loudness, so the mouth simply moves while it speaks.
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (!speaking) return;
    const timer = setInterval(() => setBeat((number) => number + 1), 180);
    return () => clearInterval(timer);
  }, [speaking]);

  return (
    <Svg width={size} height={size * 0.92} viewBox="0 0 100 92" accessibilityLabel="KothaBolo tutor">
      <Path
        d="M24 6h52a18 18 0 0 1 18 18v32a18 18 0 0 1-18 18H50L32 90V74h-8A18 18 0 0 1 6 56V24A18 18 0 0 1 24 6z"
        fill={colors.primary}
      />
      <Rect x={32} y={19} width={7} height={13} rx={3.5} fill="#fff" />
      <Rect x={61} y={19} width={7} height={13} rx={3.5} fill="#fff" />
      {mouth.map(({ x, y, height: quiet }, index) => {
        const height = speaking ? quiet * (1 + ((beat * 3 + index * 2) % 5) / 4) : quiet;
        return <Rect key={x} x={x - 3} y={y - height / 2} width={6} height={height} rx={3} fill="#fff" />;
      })}
    </Svg>
  );
}
