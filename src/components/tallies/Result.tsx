import { TallyResult } from '@/lib/tally-calc';

export default function Result({ result }: { result: TallyResult }) {
  return (
    <span className="chip" style={{ color: result === 'present' ? 'var(--green)' : 'var(--danger)' }}>
      {result}
    </span>
  );
}
