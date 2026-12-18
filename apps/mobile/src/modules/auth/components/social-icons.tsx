import Svg, { Path, Rect } from "react-native-svg";

type IconProps = {
  size?: number;
  color?: string;
};

export function AppleIcon({ size = 18, color = "#111827" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16.365 12.695c-.022-2.29 1.87-3.394 1.955-3.446-1.066-1.558-2.724-1.771-3.311-1.794-1.394-.142-2.743.835-3.452.835-.722 0-1.814-.817-2.99-.794-1.518.023-2.936.9-3.714 2.262-1.602 2.775-.408 6.87 1.132 9.115.77 1.1 1.67 2.33 2.851 2.286 1.153-.046 1.586-.736 2.98-.736 1.381 0 1.782.736 2.985.71 1.239-.02 2.02-1.11 2.768-2.22.893-1.292 1.253-2.561 1.269-2.626-.028-.012-2.438-.933-2.463-3.592ZM14.1 6.017c.624-.778 1.051-1.842.933-2.922-.903.039-2.026.618-2.671 1.38-.571.666-1.08 1.766-.949 2.811 1.011.077 2.049-.506 2.687-1.27Z"
        fill={color}
      />
    </Svg>
  );
}

export function GoogleIcon({ size = 18 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21.805 10.023h-9.76v3.955h5.601c-.242 1.307-.978 2.416-2.084 3.157v2.623h3.372c1.974-1.818 3.112-4.495 3.112-7.669 0-.706-.064-1.39-.241-2.066Z"
        fill="#4285F4"
      />
      <Path
        d="M12.045 22c2.753 0 5.061-.91 6.748-2.467l-3.372-2.623c-.913.615-2.08.98-3.376.98-2.596 0-4.797-1.752-5.584-4.108H2.98v2.707C4.656 19.818 8.084 22 12.045 22Z"
        fill="#34A853"
      />
      <Path
        d="M6.461 13.782A5.998 5.998 0 0 1 6.143 12c0-.618.11-1.222.318-1.782V7.511H2.98A9.978 9.978 0 0 0 2 12c0 1.615.388 3.144.98 4.489l3.481-2.707Z"
        fill="#FBBC05"
      />
      <Path
        d="M12.045 6.11c1.497 0 2.84.515 3.898 1.524l2.922-2.922C17.098 3.07 14.792 2 12.045 2 8.084 2 4.656 4.182 2.98 7.511l3.481 2.707c.787-2.356 2.988-4.108 5.584-4.108Z"
        fill="#EA4335"
      />
    </Svg>
  );
}

export function MailIcon({ size = 18, color = "#0047FF" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={5} width={18} height={14} rx={3} fill={color} />
      <Path
        d="m4.5 7.5 7.5 5.25 7.5-5.25"
        stroke="#FFFFFF"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function EyeIcon({ size = 18, color = "#6B7280" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function EyeOffIcon({ size = 18, color = "#6B7280" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.4 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6.4 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
