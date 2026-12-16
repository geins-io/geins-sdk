import type { CartType } from '../oms/cart';
import type { AddressType, PriceType } from '../shared';

export type ShippingDetailType = {
  id?: string;
  name?: string;
  parcelNumber?: string;
  shippingDate?: string;
  shippingId?: string;
  trackingLink?: string;
};

export type PaymentDetailsType = {
  id?: string;
  paymentId?: string;
  transactionId?: string;
  displayName?: string;
  name?: string;
  isPaid?: string;
  paymentDate?: string;
  paymentFee?: string;
  paymentOption?: string;
  reservationDate?: string;
  reservationNumber?: string;
  shippingFee?: string;
  total?: string;
};

export type RefundType = {
  id: number;
  itemId: number;
  articleNumber?: string;
  createdAt: string;
  reason?: string;
  reasonCode?: number;
  refundType?: string;
  toBalance: boolean;
  total: number;
  vat: number;
};

/**
 * Who an order is attributed to. Every field is `undefined` where the API has none.
 */
export type SalesAttributionType = {
  /** The sales rep; `undefined` when the sale is not a sales rep's. */
  repId?: number;
  /** The rep's current name; `undefined` when the rep was deleted or could not be read. */
  repName?: string;
  /** The sales organization; `undefined` when the sale is not a sales rep's. */
  organizationId?: number;
  /**
   * The organization's current name, read through the rep; `undefined` when the rep was deleted,
   * has moved to another organization, or could not be read.
   */
  organizationName?: string;
  /** The company's sales district; `undefined` when the company is in none. */
  districtId?: number;
};

export type OrderSummaryType = {
  id?: string;
  customerId?: string;
  createdAt?: string;
  completedAt?: string;
  currency?: string;
  desiredDeliveryDate?: string;
  customerOrderNumber?: string;
  goodsLabel?: string;
  message?: string;
  status?: string;
  updatedAt?: string;
  publicId?: string;
  /** The quotation the order was finalized from, if any. */
  quotationId?: string;
  quotationNumber?: string;
  /**
   * Who the order is attributed to; `undefined` when the order has no attribution. It can be set
   * on an order that is not a sales rep's, carrying only `districtId`.
   */
  sales?: SalesAttributionType;
  billingAddress?: AddressType;
  shippingAddress?: AddressType;
  cart?: CartType;
  paymentDetails?: PaymentDetailsType[];
  discount?: PriceType;
  orderTotal?: PriceType;
  paymentFee?: PriceType;
  shippingFee?: PriceType;
  vat?: PriceType;
  fromBalance?: number;
  fromBalanceFormatted?: string;
  refunds?: RefundType[];
  shippingDetails?: ShippingDetailType[];
};

export type ValidateOrderConditionsResponseType = {
  isValid: boolean;
  message: string;
};

export type ValidateOrderCreationResponseType = {
  isValid?: boolean;
  message?: string;
  customerGroup?: string;
};
