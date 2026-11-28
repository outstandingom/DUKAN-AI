import { Badge } from '../../components/ui/Badge';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import type { ProductMatch } from '../../types/api';

interface CallVerifySheetProps {
  open: boolean;
  target: ProductMatch | null;
  verifiedPrice: number | null;
  verifiedStock: number | null;
  onClose: () => void;
  onConfirmAdd: () => void;
}

export function CallVerifySheet({
  open,
  target,
  verifiedPrice,
  verifiedStock,
  onClose,
  onConfirmAdd,
}: CallVerifySheetProps) {
  const done = verifiedPrice !== null;

  return (
    <BottomSheet open={open} onClose={onClose} title="Calling Shopkeeper">
      <div className="sub">
        {done ? 'Live stock confirmed' : `Calling ${target?.shopName ?? 'shopkeeper'} via Exotel...`}
      </div>
      <div className="bar-track">
        <div
          className="bar-fill"
          style={{
            width: done ? '100%' : '55%',
            background: done ? 'var(--green)' : 'var(--mic)',
          }}
        />
      </div>
      {done && (
        <>
          <Badge tone="ok" icon="verified">
            In Stock ({verifiedStock}) • ₹{verifiedPrice} • Call Verified
          </Badge>
          <Button variant="primary" onClick={onConfirmAdd}>
            Add to Basket • ₹{verifiedPrice}
          </Button>
        </>
      )}
    </BottomSheet>
  );
}
