import Image from 'next/image';

export default function Thumb({
  photo,
  name,
  size = 44,
}: {
  photo?: string;
  name: string;
  size?: number;
}) {
  return (
    <span
      className="relative inline-block shrink-0 overflow-hidden rounded-md"
      style={{ width: size, height: size, background: 'var(--raised)', border: '1px solid var(--line)' }}
    >
      {photo && (
        <Image src={`/api/photos/${photo}`} alt={name} fill sizes={`${size}px`} className="object-cover" />
      )}
    </span>
  );
}
