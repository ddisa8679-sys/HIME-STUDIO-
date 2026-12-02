import React from "react";
import Svg, { Path, Circle, Rect, Line, Polyline } from "react-native-svg";

type IconName =
  | "home" | "search" | "calendar" | "user" | "settings"
  | "briefcase" | "heart" | "globe" | "shield" | "help"
  | "info" | "logout" | "trash" | "language" | "sparkle"
  | "arrow-right" | "chevron-right" | "bell" | "lock" | "sliders";

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number };

export default function PremiumIcon({ name, size = 20, color = "#C7A0AD", strokeWidth = 1.65 }: Props) {
  const common = { stroke: color, strokeWidth, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" as const };
  const shapes: Record<IconName, React.ReactNode> = {
    home: <><Path {...common} d="M3.5 10.5 12 3.8l8.5 6.7" /><Path {...common} d="M5.5 9.5v10h13v-10M9.5 19.5v-6h5v6" /></>,
    search: <><Circle {...common} cx="10.5" cy="10.5" r="6.5" /><Path {...common} d="m15.5 15.5 5 5" /></>,
    calendar: <><Rect {...common} x="3.5" y="5" width="17" height="16" rx="3" /><Path {...common} d="M7.5 3.5v4M16.5 3.5v4M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01" /></>,
    user: <><Circle {...common} cx="12" cy="8" r="4" /><Path {...common} d="M4.5 20c.7-4 3.2-6 7.5-6s6.8 2 7.5 6" /></>,
    settings: <><Circle {...common} cx="12" cy="12" r="3.2" /><Path {...common} d="m19.4 15 .1.1 1.2 2-2 2-2-1.2-.2-.1-1.5.6-.4 2.2h-2.8l-.4-2.2-1.5-.6-.2.1-2 1.2-2-2 1.2-2 .1-.2-.6-1.5-2.2-.4V8.2l2.2-.4.6-1.5-.1-.2-1.2-2 2-2 2 1.2.2.1 1.5-.6.4-2.2h2.8l.4 2.2 1.5.6.2-.1 2-1.2 2 2-1.2 2-.1.2.6 1.5 2.2.4v2.8l-2.2.4z" transform="translate(0 1)" /></>,
    briefcase: <><Rect {...common} x="3" y="7" width="18" height="14" rx="2.5" /><Path {...common} d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" /></>,
    heart: <Path {...common} d="M20.5 8.8c0 5-8.5 10.4-8.5 10.4S3.5 13.8 3.5 8.8a4.6 4.6 0 0 1 8.5-2.3 4.6 4.6 0 0 1 8.5 2.3Z" />,
    globe: <><Circle {...common} cx="12" cy="12" r="9" /><Path {...common} d="M3.5 12h17M12 3c2.3 2.5 3.4 5.5 3.4 9s-1.1 6.5-3.4 9c-2.3-2.5-3.4-5.5-3.4-9S9.7 5.5 12 3Z" /></>,
    shield: <><Path {...common} d="M12 3 19 6v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6z" /><Path {...common} d="m8.5 12 2.2 2.2 4.8-4.8" /></>,
    help: <><Circle {...common} cx="12" cy="12" r="9" /><Path {...common} d="M9.5 9a2.6 2.6 0 1 1 4.6 1.7c-1.2 1.1-2.1 1.4-2.1 3M12 17.5h.01" /></>,
    info: <><Circle {...common} cx="12" cy="12" r="9" /><Path {...common} d="M12 11v5M12 7.5h.01" /></>,
    logout: <><Path {...common} d="M10 4H5.5A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20H10M14 8l4 4-4 4M18 12H9" /></>,
    trash: <><Path {...common} d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 10v7M14 10v7" /></>,
    language: <><Path {...common} d="M4 6h11M9.5 4v2c0 4-2.5 7-5.5 8M6 9c1.5 2.5 3.5 4.3 6 5.5M13 20l4-10 4 10M14.5 17h5" /></>,
    sparkle: <><Path {...common} d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l1 2.5 2.5 1-2.5 1L19 22l-1-2.5-2.5-1 2.5-1z" /></>,
    "arrow-right": <><Path {...common} d="M4 12h15M13 6l6 6-6 6" /></>,
    "chevron-right": <Path {...common} d="m9 5 7 7-7 7" />,
    bell: <><Path {...common} d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    lock: <><Rect {...common} x="4" y="10" width="16" height="11" rx="2" /><Path {...common} d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    sliders: <><Path {...common} d="M4 6h6M14 6h6M4 12h2M10 12h10M4 18h8M16 18h4" /><Circle {...common} cx="12" cy="6" r="2"/><Circle {...common} cx="8" cy="12" r="2"/><Circle {...common} cx="14" cy="18" r="2"/></>
  };
  return <Svg width={size} height={size} viewBox="0 0 24 24">{shapes[name]}</Svg>;
}
