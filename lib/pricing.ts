export interface PricedLineItem {
  price: number;
  quantity: number;
}

export interface CouponSpec {
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number | null;
}

export interface OrderPricingBreakdown {
  subtotal: number;
  baseDiscount: number;
  couponDiscount: number;
  discount: number;
  deliveryFee: number;
  total: number;
}

export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_FEE = 40;

export function toIntegerCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

export function calculateOrderPricing(
  items: PricedLineItem[],
  coupon?: CouponSpec | null
): OrderPricingBreakdown {
  // Always normalize unit prices and quantities to integer currency units
  const subtotal = items.reduce((sum, item) => {
    const unitPrice = toIntegerCurrency(Number(item.price));
    const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
    return sum + unitPrice * qty;
  }, 0);

  // Consistent 10% instant basket discount on orders >= 100
  const baseDiscount = subtotal >= 100 ? Math.floor(subtotal * 0.1) : 0;
  const afterBase = Math.max(0, subtotal - baseDiscount);

  let couponDiscount = 0;
  if (coupon && subtotal >= toIntegerCurrency(coupon.minOrderAmount)) {
    if (coupon.discountType === "PERCENT") {
      couponDiscount = Math.floor((afterBase * coupon.discountValue) / 100);
      if (coupon.maxDiscount && coupon.maxDiscount > 0) {
        couponDiscount = Math.min(
          couponDiscount,
          toIntegerCurrency(coupon.maxDiscount)
        );
      }
    } else {
      couponDiscount = Math.min(
        afterBase,
        toIntegerCurrency(coupon.discountValue)
      );
    }
  }

  const discount = baseDiscount + couponDiscount;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const deliveryFee =
    subtotal === 0 || discountedSubtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;
  const total = Math.max(0, discountedSubtotal + deliveryFee);

  return {
    subtotal,
    baseDiscount,
    couponDiscount,
    discount,
    deliveryFee,
    total,
  };
}
