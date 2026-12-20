import Svg, { Path, Rect } from "react-native-svg";

type IconProps = {
  size?: number;
  color?: string;
};

export function GitHubIcon({ size = 18, color = "#111827" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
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
