import { Ellipse, Path } from "react-native-svg";
import { MASCOT_COLORS } from "../mascot.config";

export function Highlight() {
  return (
    <>
      <Path
        d="M 52 54 C 60 40, 79 31, 91 34 C 96 36, 95 43, 86 48 C 75 54, 65 62, 57 63 C 51 64, 48 59, 52 54 Z"
        fill={MASCOT_COLORS.highlight}
        opacity={0.76}
      />
      <Ellipse
        cx={44}
        cy={72}
        rx={4.5}
        ry={7}
        transform="rotate(32 44 72)"
        fill={MASCOT_COLORS.highlight}
        opacity={0.72}
      />
    </>
  );
}
