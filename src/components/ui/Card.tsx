import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export default function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-lg border p-5 ${className}`}
      style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
    >
      {children}
    </div>
  );
}
