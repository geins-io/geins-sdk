---
title: Get Order
description: How to get an order in the Geins OMS Package
tags:
  - sdk
  - oms
  - order
  - get-order
---

### Get Order

The `get` method retrieves an order summary based on the public order ID. This is useful for looking up order details after an order has been placed.

To get an order summary, use the `get` method:

```typescript
const orderSummary = await geinsOMS.order.get({
  publicOrderId: 'your-public-order-id',
});
```

### Configured rows

Each row of `orderSummary.cart.items` carries its product's type in `product.type`, such as `product` or `configurable`. A configured row is one whose `product.type` is `configurable`. It carries its `configuration`, the `summary` and the committed `sections` where the API recorded them, with `articleNumber`, `discountPercent` and `weightPerUnit`, but `configuration` is `undefined` on a configured row when the API could not read it from the provider, so never tell a configured row by its `configuration`. `configuration` is also `undefined` on a row that is not configured. An order row has no committed id, so `configurationId` and `configuration.committedConfigurationId` are `undefined` on every row.

```typescript
const configured = orderSummary?.cart?.items.filter((row) => row.product?.type === 'configurable') ?? [];
```

### The quotation an order came from

An order placed by finalizing a quotation names it in `quotationId` and `quotationNumber`. Both are `undefined` on an order that did not come from a quotation, and on one placed before the API recorded the link.

```typescript
if (orderSummary?.quotationId) {
  console.log(`From quotation ${orderSummary.quotationNumber}`);
}
```

### Who the order is attributed to

`sales` says who the order is attributed to: the sales rep (`repId`, `repName`), the rep's sales organization (`organizationId`, `organizationName`) and the company's sales district (`districtId`). `sales` is `undefined` when the order has no attribution, and each field is `undefined` where the API has none. An order that is not a sales rep's can still carry `sales` with only `districtId`, so tell a rep's order by its rep. The names are the rep's and the organization's current ones: `repName` is `undefined` when the rep was deleted or could not be read, and `organizationName` also when the rep has moved to another organization.

```typescript
const { repName, organizationName } = orderSummary?.sales ?? {};
if (repName) {
  console.log(`Attributed to ${[repName, organizationName].filter(Boolean).join(', ')}`);
}
```
