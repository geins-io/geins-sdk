---
'@geins/types': minor
'@geins/oms': minor
---

Read whether each configuration option's quantity can be changed, and stop reading the option
group's quantity fields.

**Breaking:** `ConfigurationOptionGroupType` no longer has `minQuantity`, `maxQuantity` or
`quantityEditable`. The Merchant API deprecates them on the group and will remove them. Read
`quantityEditable`, `minQuantity` and `maxQuantity` on each option instead.

`ConfigurationOptionType` gets `quantityEditable: boolean`: `true` when the shopper may change the
option's quantity between its `minQuantity` and `maxQuantity`, `false` when the quantity is fixed
or the ERP calculates it. It does not depend on whether the option is selected. Every configuration
call that returns a session (get, create, apply changes, reopen a cart item) selects it, so it needs
a Merchant API that has `CpqOptionType.quantityEditable`.
