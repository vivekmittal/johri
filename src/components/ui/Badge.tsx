interface BadgeProps {
  label: string;
  variant?: 'default' | 'gold' | 'green' | 'red';
}

const variantStyles: Record<string, string> = {
  default: 'text-(--muted) border-(--line)',
  gold: 'text-(--amber) border-(--line)',
  green: 'text-(--green) border-(--line)',
  red: 'text-(--danger) border-(--line)',
};

export default function Badge({ label, variant = 'default' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[5px] border px-1.5 py-px font-mono text-[11px] ${variantStyles[variant]}`}
    >
      {label}
    </span>
  );
}
