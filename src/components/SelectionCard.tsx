import { ReactNode } from 'react';
import './SelectionCard.css';

interface SelectionCardProps {
  title: string;
  description?: string;
  badge?: string;
  active?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  onClick?: () => void;
}

export const SelectionCard = ({
  title,
  description,
  badge,
  active = false,
  disabled = false,
  icon,
  onClick
}: SelectionCardProps) => {
  return (
    <button
      type="button"
      className={`selection-card${active ? ' selection-card--active' : ''}${
        disabled ? ' selection-card--disabled' : ''
      }`}
      onClick={onClick}
      disabled={disabled}
    >
      <div className="selection-card__header">
        <span className="selection-card__title">{title}</span>
        {badge ? <span className="selection-card__badge">{badge}</span> : null}
      </div>
      {icon ? <div className="selection-card__icon">{icon}</div> : null}
      {description ? (
        <p className="selection-card__description">{description}</p>
      ) : null}
    </button>
  );
};

export default SelectionCard;

