type Tone = 'neutral' | 'success' | 'warning' | 'danger';

type StatusBadgeProps = {
  label: string;
  tone?: Tone;
};

const symbols: Record<Tone, string> = {
  neutral: '●',
  success: '✓',
  warning: '!',
  danger: '✕',
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <span className={`badge badge--${tone}`}>
      <span aria-hidden="true">{symbols[tone]} </span>
      {label}
    </span>
  );
}
