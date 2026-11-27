const AVATAR_TONES = [
  'bg-blue-100 text-blue-800 border-blue-200',
  'bg-sky-100 text-sky-800 border-sky-200',
  'bg-indigo-100 text-indigo-800 border-indigo-200',
  'bg-teal-100 text-teal-800 border-teal-200',
  'bg-cyan-100 text-cyan-800 border-cyan-200',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'E';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EmployeeAvatar({ name }: { name: string }) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 997;
  }
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];

  return (
    <span
      className={`w-8 h-8 rounded-full border inline-flex items-center justify-center text-xs font-bold shrink-0 select-none ${tone}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
