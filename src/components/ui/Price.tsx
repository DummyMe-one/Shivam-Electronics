export interface PriceProps {
  amount: number;
  compareAt?: number;
  currency?: string;
  size?: 'md' | 'lg';
}

export function Price({ amount, compareAt, currency = 'INR', size = 'md' }: PriceProps) {
  const format = (value: number) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
  const originalAmount = compareAt !== undefined && compareAt > amount ? compareAt : undefined;

  return (
    <div className={`commerce-price commerce-price--${size}`}>
      <span className={originalAmount !== undefined ? 'commerce-price__sale' : 'commerce-price__amount'}>{format(amount)}</span>
      {originalAmount !== undefined && (
        <>
          <span className="commerce-price__compare">{format(originalAmount)}</span>
          <span className="commerce-price__discount">
            {Math.round(((originalAmount - amount) / originalAmount) * 100)}% off
          </span>
        </>
      )}
    </div>
  );
}
