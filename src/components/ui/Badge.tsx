interface BadgeProps {
  label: string;
  variant?: 'default' | 'gold' | 'green' | 'red';
}

const variantStyles: Record<string, string> = {
  default: 'bg-[#2A3A52] text-[#8A9BB8]',
  gold: 'bg-[#2A2010] text-[#C9A84C] border border-[#C9A84C]/30',
  green: 'bg-[#0F2A1E] text-[#4CAF82] border border-[#4CAF82]/30',
  red: 'bg-[#2A0F0F] text-[#E05252] border border-[#E05252]/30',
};

export default function Badge({ label, variant = 'default' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${variantStyles[variant]}`}
    >
      {label}
    </span>
  );
}
