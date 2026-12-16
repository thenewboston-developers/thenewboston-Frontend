import * as S from './Styles';

const INSERT_LENGTH = (2 * Math.PI * 20) / 16;

const formatChip = (amount: number) => {
  if (amount >= 1000000) return `${Math.floor(amount / 100000) / 10}M`;
  if (amount >= 1000) return `${Math.floor(amount / 100) / 10}K`;
  return String(amount);
};

const getFontSize = (label: string) => {
  if (label.length <= 2) return 16;
  return label.length === 3 ? 13 : 10.5;
};

const Chip = ({amount}: {amount: number}) => {
  const label = formatChip(amount);
  return (
    <S.Chip aria-label={`${amount.toLocaleString()} TNB`} key={amount} role="img">
      <svg aria-hidden="true" viewBox="0 0 48 48">
        <circle cx="24" cy="24" fill="#cd243a" r="23.5" />
        <circle
          cx="24"
          cy="24"
          fill="none"
          r="20"
          stroke="#fff9e9"
          strokeDasharray={`${INSERT_LENGTH} ${INSERT_LENGTH}`}
          strokeWidth="7"
          transform="rotate(-11.25 24 24)"
        />
        <circle cx="24" cy="24" fill="none" r="22.9" stroke="#5c0b2580" strokeWidth="0.7" />
        <circle cx="24" cy="24" fill="#a51a2c" r="17" stroke="#fffaf0" strokeDasharray="2 2" strokeWidth="0.75" />
        <circle cx="24" cy="24" fill="#fff6dd" r="14.8" stroke="#701426" strokeWidth="0.9" />
        <circle cx="24" cy="24" fill="none" r="13.4" stroke="#d7ae68" strokeWidth="0.8" />
        <path d="M3 19a21.6 21.6 0 0 1 42 0C34 27 12 27 3 19Z" fill="#ffffff" opacity="0.15" />
        <text
          dominantBaseline="central"
          fill="#39131a"
          fontSize={getFontSize(label)}
          fontWeight="800"
          textAnchor="middle"
          x="24"
          y="24.4"
        >
          {label}
        </text>
      </svg>
    </S.Chip>
  );
};

export default Chip;
