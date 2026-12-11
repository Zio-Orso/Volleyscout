import React from 'react';
import type {ActionCode} from '../types/volley';

interface ActionCodeDisplayProps {
  code: ActionCode;
  size?: 'lg' | 'sm';
}

export const ActionCodeDisplay: React.FC<ActionCodeDisplayProps> = ({
  code,
  size = 'lg',
}) => {
  const isDoubleMinus = code.endsWith('--');
  const isSingleMinus = !isDoubleMinus && code.endsWith('-');
  const isPlus = code.endsWith('+');

  if (code === 'ROT') {
    return (
      <span className={size === 'lg' ? 'font-display text-xl font-extrabold leading-none' : 'font-display text-sm font-bold leading-none'}>
        Rot
      </span>
    );
  }

  const base = isDoubleMinus
    ? code.slice(0, -2)
    : isSingleMinus || isPlus
      ? code.slice(0, -1)
      : code;

  const barClass =
    size === 'lg'
      ? 'inline-block h-[3.5px] rounded-[1px] bg-current'
      : 'inline-block h-[2.5px] rounded-[1px] bg-current';

  return (
    <span
      className={`font-display inline-flex items-center leading-none ${
        size === 'lg' ? 'text-2xl font-extrabold' : 'text-base font-bold'
      }`}
      aria-label={code}
    >
      <span>{base}</span>
      {isSingleMinus && (
        <span className="ml-1 inline-flex items-center" aria-hidden="true">
          <span className={`${barClass} ${size === 'lg' ? 'w-2.5' : 'w-2'}`} />
        </span>
      )}
      {isDoubleMinus && (
        <span
          className={`ml-1 inline-flex items-center ${size === 'lg' ? 'gap-[3px]' : 'gap-[2.5px]'}`}
          aria-hidden="true"
        >
          <span className={`${barClass} ${size === 'lg' ? 'w-2' : 'w-1.5'}`} />
          <span className={`${barClass} ${size === 'lg' ? 'w-2' : 'w-1.5'}`} />
        </span>
      )}
      {isPlus && (
        <span className="ml-0.5" aria-hidden="true">
          +
        </span>
      )}
    </span>
  );
};
