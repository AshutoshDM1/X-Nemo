import { View } from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { Mascot, type MascotState } from "@/components/mascot";

const SPLASH_MASCOT_STATES: readonly MascotState[] = [
  "happy",
  "thinking",
  "surprised",
  "listening",
  "idle",
];

function WalletIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7.5A2.5 2.5 0 0 1 6.5 5h10A2.5 2.5 0 0 1 19 7.5V9h-3.5A2.5 2.5 0 0 0 13 11.5v1A2.5 2.5 0 0 0 15.5 15H19v1.5A2.5 2.5 0 0 1 16.5 19h-10A2.5 2.5 0 0 1 4 16.5v-9Z"
        stroke="#1E1B18"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M15.5 10.5H20a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4.5a1.5 1.5 0 0 1 0-3Z"
        stroke="#1E1B18"
        strokeWidth={1.8}
      />
      <Circle cx={16} cy={12.5} r={0.8} fill="#1E1B18" />
    </Svg>
  );
}

function BarChartIcon() {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
      <Rect x={4.5} y={13} width={3.2} height={6} rx={1.2} fill="#2E1035" />
      <Rect x={10.4} y={9.5} width={3.2} height={9.5} rx={1.2} fill="#2E1035" />
      <Rect x={16.3} y={5.5} width={3.2} height={13.5} rx={1.2} fill="#2E1035" />
    </Svg>
  );
}

function PieChartIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={7.5} stroke="#14532D" strokeWidth={1.8} />
      <Path
        d="M12 4.5V12l6.2 4.2M12 12l6.8-2.2"
        stroke="#14532D"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ReceiptIcon() {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 4.5h11v15l-2.2-1.5-2.2 1.5-2.2-1.5-2.2 1.5-2.2-1.5v-15Z"
        stroke="#0F172A"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Line
        x1={9.5}
        y1={9}
        x2={14.5}
        y2={9}
        stroke="#0F172A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Line
        x1={9.5}
        y1={12.5}
        x2={13}
        y2={12.5}
        stroke="#0F172A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function SplashCollage() {
  return (
    <View className="relative h-[260px] w-[300px] items-center justify-center">
      {/* Top-right blue sparkle lines */}
      <View className="absolute top-[16px] right-[52px] z-20">
        <Svg width={48} height={48} viewBox="0 0 48 48" fill="none">
          <Line
            x1={8}
            y1={22}
            x2={16}
            y2={8}
            stroke="#0066FF"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <Line
            x1={19}
            y1={28}
            x2={34}
            y2={16}
            stroke="#0066FF"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <Line
            x1={23}
            y1={36}
            x2={39}
            y2={33}
            stroke="#0066FF"
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        </Svg>
      </View>

      {/* Top-left yellow wallet tile */}
      <View
        style={{ transform: [{ rotate: "-14deg" }] }}
        className="absolute top-[10px] left-[54px] z-10 h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-[#FEF08A]"
      >
        <WalletIcon />
      </View>

      {/* Mid-left pink bar chart tile */}
      <View
        style={{ transform: [{ rotate: "-18deg" }] }}
        className="absolute top-[86px] left-[16px] z-20 h-[66px] w-[66px] items-center justify-center rounded-[20px] bg-[#F5C2FA]"
      >
        <BarChartIcon />
      </View>

      {/* Mid-right green pie chart tile */}
      <View
        style={{ transform: [{ rotate: "14deg" }] }}
        className="absolute top-[88px] right-[16px] z-10 h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-[#A7F3D0]"
      >
        <PieChartIcon />
      </View>

      {/* Center Mascot */}
      <View className="z-20 items-center justify-center">
        <Mascot size={126} cycleStates={SPLASH_MASCOT_STATES} cycleIntervalMs={3000} interactive />
      </View>

      {/* Bottom-right blue receipt tile */}
      <View
        style={{ transform: [{ rotate: "-12deg" }] }}
        className="absolute right-[52px] bottom-[34px] z-30 h-[64px] w-[64px] items-center justify-center rounded-[18px] bg-[#BAE6FD]"
      >
        <ReceiptIcon />
      </View>

      {/* Soft ground shadow beneath mascot */}
      <View className="absolute bottom-[10px] z-10 h-[12px] w-[108px] rounded-full bg-[#DBEAFE]" />
    </View>
  );
}
