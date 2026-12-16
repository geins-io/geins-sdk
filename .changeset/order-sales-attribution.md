---
'@geins/types': minor
'@geins/oms': minor
---

Read who an order is attributed to in the order read.

The order read (`order.get`) now selects `sales { repId repName organizationId organizationName districtId }`,
and `OrderSummaryType` gets `sales?: SalesAttributionType`. `sales` is `undefined` when the order has
no attribution, and each field is `undefined` where the API has none:

- `repId` and `organizationId` are `undefined` when the sale is not a sales rep's. An order that is
  not a rep's can still carry `sales` with only `districtId`, so tell a rep's order by its rep, not by
  `sales`.
- `repName` and `organizationName` are the rep's and the organization's current names. `repName` is
  `undefined` when the rep was deleted or could not be read; `organizationName` also when the rep has
  moved to another organization.
- `districtId` is the company's sales district, `undefined` when the company is in none.
