import { useEffect, useRef } from 'react';
import { splitDuration, useNow } from '../lib/time';

const two = (value: number) => String(value).padStart(2, '0');

interface CountdownProps {
  until: string;
  /** How far the server's clock is ahead of this browser's, in milliseconds. */
  clockOffset: number;
  onEnd?: () => void;
  /** Sets the numerals as large as the screen is wide. */
  fill?: boolean;
  className?: string;
}

export function Countdown({ until, clockOffset, onEnd, fill, className = '' }: CountdownProps) {
  const left = new Date(until).getTime() - (useNow() + clockOffset);
  const ended = left <= 0;
  const notified = useRef(false);

  useEffect(() => {
    if (!ended || notified.current) return;
    notified.current = true;
    onEnd?.();
  }, [ended, onEnd]);

  const { days, hours, minutes, seconds } = splitDuration(left);
  const size = fill ? (days > 0 ? 'text-[18vw]' : 'text-[25vw]') : '';
  return (
    // Screen readers get the publish time next to this, not an announcement every second.
    <span role="timer" aria-live="off" className={`clock whitespace-nowrap ${size} ${className}`}>
      {days > 0 && `${days}d `}
      {two(hours)}:{two(minutes)}:{two(seconds)}
    </span>
  );
}
