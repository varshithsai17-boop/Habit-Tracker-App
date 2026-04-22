// SF Symbol-like SVG icons for iOS-style UI
// Stroke icons = inactive/outline state
// Filled icons = active/selected state

export function Icon({ name, size = 24, color = 'currentColor', strokeWidth = 1.75, className, style }) {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    style,
    'aria-hidden': true,
  };

  switch (name) {
    // --- Navigation ---
    case 'house':
      return (
        <svg {...base}>
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9.5Z" />
          <path d="M9 21V12h6v9" />
        </svg>
      );

    case 'house.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
          <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
        </svg>
      );

    // --- Fitness (dumbbell / figure.run) ---
    case 'dumbbell':
      return (
        <svg {...base}>
          <path d="M6.5 6.5h11" />
          <rect x="3" y="4.5" width="3" height="4" rx="1" />
          <rect x="18" y="4.5" width="3" height="4" rx="1" />
          <rect x="1.5" y="5.5" width="2" height="2" rx="0.5" />
          <rect x="20.5" y="5.5" width="2" height="2" rx="0.5" />
        </svg>
      );

    case 'dumbbell.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <rect x="1" y="9" width="4" height="6" rx="1.5" />
          <rect x="19" y="9" width="4" height="6" rx="1.5" />
          <rect x="4.5" y="7" width="4" height="10" rx="1" />
          <rect x="15.5" y="7" width="4" height="10" rx="1" />
          <rect x="8" y="11" width="8" height="2" rx="1" />
        </svg>
      );

    case 'figure.run':
      return (
        <svg {...base}>
          <circle cx="13" cy="4" r="1.5" />
          <path d="M5.5 16.5 9 12.5l2 2 3-4 3.5 4" />
          <path d="m8 19 2-3" />
          <path d="m14.5 17 2 2" />
          <path d="M10 10.5 8 13" />
          <path d="m14 8-2.5 4" />
        </svg>
      );

    // --- Diet (fork & knife) ---
    case 'fork.knife':
      return (
        <svg {...base}>
          <path d="M3 2v6c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V2" />
          <path d="M7 2v20" />
          <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" />
        </svg>
      );

    case 'fork.knife.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M11 2a1 1 0 0 0-1 1v5a3 3 0 0 0 2 2.83V21a1 1 0 0 0 2 0v-10.17A3 3 0 0 0 16 8V3a1 1 0 0 0-2 0v4h-1V3a1 1 0 0 0-2 0v4H9V3a1 1 0 0 0-1-1ZM20 2a1 1 0 0 0-1 1v6a4 4 0 0 1-3 3.87V21a1 1 0 0 0 2 0v-8.13A4 4 0 0 0 21 9V3a1 1 0 0 0-1-1Z" />
        </svg>
      );

    // --- GMAT (book) ---
    case 'book':
      return (
        <svg {...base}>
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        </svg>
      );

    case 'book.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M21 4a1 1 0 0 0-1-1H6.5A3.5 3.5 0 0 0 3 6.5v11A3.5 3.5 0 0 0 6.5 21H20a1 1 0 0 0 1-1V4ZM6.5 19A1.5 1.5 0 0 1 5 17.5V6.5A1.5 1.5 0 0 1 6.5 5H19v12H6.5a3.5 3.5 0 0 0-1.5.33V17.5A1.5 1.5 0 0 1 6.5 16H19v-1H6.5A3.5 3.5 0 0 0 3 17.5v.17A3.49 3.49 0 0 0 6.5 19Z" />
        </svg>
      );

    // --- NoFap (brain / shield) ---
    case 'brain':
      return (
        <svg {...base}>
          <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z" />
          <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z" />
        </svg>
      );

    case 'brain.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96-.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z" />
          <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96-.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z" />
        </svg>
      );

    // --- More (ellipsis) ---
    case 'ellipsis':
      return (
        <svg {...base} fill={color} stroke="none">
          <circle cx="5" cy="12" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
        </svg>
      );

    case 'ellipsis.circle':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="8.5" cy="12" r="1" fill={color} stroke="none" />
          <circle cx="12" cy="12" r="1" fill={color} stroke="none" />
          <circle cx="15.5" cy="12" r="1" fill={color} stroke="none" />
        </svg>
      );

    case 'ellipsis.circle.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2Zm-3.5 11a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm3.5 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm3.5 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
        </svg>
      );

    // --- Checkmark ---
    case 'checkmark':
      return (
        <svg {...base}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );

    case 'checkmark.circle.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2Zm4.95-1.44L10.5 14.01l-3.45-3.45a1 1 0 1 0-1.41 1.41l4.16 4.16a1 1 0 0 0 1.41 0l7.16-7.16a1 1 0 0 0-1.42-1.41Z" />
        </svg>
      );

    // --- Chevron ---
    case 'chevron.right':
      return (
        <svg {...base} strokeWidth={2}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      );

    // --- Flame (streak) ---
    case 'flame':
      return (
        <svg {...base}>
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z" />
        </svg>
      );

    case 'flame.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M11.4 1.4C11 .9 10.2 1 10 1.6c-.4 1.4-.3 2.8.3 4C9.2 4.2 8 2.3 8 2.3c-.4-.6-1.3-.5-1.5.2C5.8 5 6 7.5 7.1 9.6A5 5 0 0 0 5 14a7 7 0 0 0 14 0c0-3.5-2-5.4-4-7.4-1-1-.6-3.2-.6-3.2-.1-.6-.8-1-1.3-.7A8 8 0 0 0 11.4 5 11 11 0 0 1 11.4 1.4Z" />
        </svg>
      );

    // --- Trophy (points) ---
    case 'trophy':
      return (
        <svg {...base}>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      );

    // --- Line chart (analytics) ---
    case 'chart.bar':
      return (
        <svg {...base}>
          {/* L-shaped axis */}
          <path d="M3 3v18h18" strokeLinecap="round" strokeLinejoin="round" />
          {/* Rising line with a dip — matching the image */}
          <polyline points="6,16 10,10 14,13 19,5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'chart.bar.fill':
      return (
        <svg {...base}>
          <path d="M3 3v18h18" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="6,16 10,10 14,13 19,5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    // --- Target (goals) ---
    case 'target':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );

    // --- Sparkles (AI) ---
    case 'sparkles':
      return (
        <svg {...base}>
          <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
          <path d="M5 3v4" />
          <path d="M3 5h4" />
          <path d="M19 17v4" />
          <path d="M17 19h4" />
        </svg>
      );

    // --- Settings (gearshape) ---
    case 'gearshape':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );

    case 'gearshape.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
          <path d="M20.83 9.27 19.53 9a1 1 0 0 1-.77-.68l-.4-1.27a1 1 0 0 1 .2-1l.92-.93a1 1 0 0 0 0-1.41l-1.19-1.19a1 1 0 0 0-1.41 0l-.93.92a1 1 0 0 1-1 .2L13.68 3.24a1 1 0 0 1-.68-.77L12.73 1.17A1 1 0 0 0 11.74.17H10.06a1 1 0 0 0-.99.86L8.8 2.47a1 1 0 0 1-.68.77L6.85 3.64a1 1 0 0 1-1-.2l-.92-.92a1 1 0 0 0-1.41 0L2.33 3.71a1 1 0 0 0 0 1.41l.92.93a1 1 0 0 1 .2 1l-.4 1.27a1 1 0 0 1-.77.68l-1.3.27A1 1 0 0 0 .17 10.06v1.88a1 1 0 0 0 .86.99l1.3.27a1 1 0 0 1 .77.68l.4 1.27a1 1 0 0 1-.2 1l-.92.92a1 1 0 0 0 0 1.41l1.19 1.19a1 1 0 0 0 1.41 0l.92-.92a1 1 0 0 1 1-.2l1.27.4a1 1 0 0 1 .68.77l.27 1.3a1 1 0 0 0 .99.86h1.88a1 1 0 0 0 .99-.86l.27-1.3a1 1 0 0 1 .68-.77l1.27-.4a1 1 0 0 1 1 .2l.92.92a1 1 0 0 0 1.41 0l1.19-1.19a1 1 0 0 0 0-1.41l-.92-.92a1 1 0 0 1-.2-1l.4-1.27a1 1 0 0 1 .77-.68l1.3-.27a1 1 0 0 0 .86-.99v-1.88a1 1 0 0 0-.86-.99ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z" />
        </svg>
      );

    // --- Magnifying glass (search) ---
    case 'magnifyingglass':
      return (
        <svg {...base}>
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
      );

    // --- Droplet (water intake) ---
    case 'droplet':
      return (
        <svg {...base}>
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
      );

    case 'droplet.fill':
      return (
        <svg {...base} fill={color} stroke="none">
          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </svg>
      );

    // --- Pencil (edit) ---
    case 'pencil':
      return (
        <svg {...base}>
          <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
        </svg>
      );

    // --- Trash (delete) ---
    case 'trash':
      return (
        <svg {...base}>
          <path d="M3 6h18" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );

    // --- Plus (add) ---
    case 'plus':
      return (
        <svg {...base}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );

    // --- Person (profile) ---
    case 'person.circle':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="10" r="3" />
          <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
        </svg>
      );

    default:
      return null;
  }
}
