# @geins/oms

## 0.17.0

### Minor Changes

- de129c2: Read who an order is attributed to in the order read.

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

## 0.16.0

### Minor Changes

- 00c3c93: Read whether each configuration option's quantity can be changed, and stop reading the option
  group's quantity fields.

  **Breaking:** `ConfigurationOptionGroupType` no longer has `minQuantity`, `maxQuantity` or
  `quantityEditable`. The Merchant API deprecates them on the group and will remove them. Read
  `quantityEditable`, `minQuantity` and `maxQuantity` on each option instead.

  `ConfigurationOptionType` gets `quantityEditable: boolean`: `true` when the shopper may change the
  option's quantity between its `minQuantity` and `maxQuantity`, `false` when the quantity is fixed
  or the ERP calculates it. It does not depend on whether the option is selected. Every configuration
  call that returns a session (get, create, apply changes, reopen a cart item) selects it, so it needs
  a Merchant API that has `CpqOptionType.quantityEditable`.

## 0.15.0

## 0.14.0

### Minor Changes

- bbab1f8: Read each cart line's discount type, and add `PRICE_LIST` to the discount types.

  The cart fragment now selects `product.discountType`, so every read that returns a cart (cart,
  checkout, order) has it, and `CartItemProductType` gets it as an optional `GeinsDiscountType`. It
  is `undefined` where the API answers none. `GeinsDiscountType` gains `PriceListType`
  (`PRICE_LIST`), which the Merchant API returns for a price from a customer price list that is not
  enforced.

## 0.13.0

### Minor Changes

- 17273fc: Read the quotation an order was finalized from in the order read.

  The order read (`order.get`) now selects `quotationId` and `quotationNumber`, and
  `OrderSummaryType` gets both as optional strings. They are `undefined` on an order that did not
  come from a quotation, and on one placed before the API recorded the link.

## 0.12.2

## 0.12.1

### Patch Changes

- 31dd999: Keep the code of a refused order.

  `checkout.createOrder` still answers a refused order with `{ created: false, message }`, and now adds
  `code` when Geins sent an `extensions.code` with the refusal (for example `INVALID_IDENTITY_NUMBER`).
  Before this, the code was dropped and only the message was left. Many refusals carry no code, such as
  validation errors, so `code` is optional. `CreateOrderResponseType` gets `code?: string`, and
  `@geins/core` exports `graphQLErrorCode(error)`, which reads the first code from a failed call's
  GraphQL errors. A placed order is answered as before.

## 0.12.0

### Patch Changes

- 2296463: Read the asset library URL of cart, configuration and widget images, and export `CheckoutStatus`.

  The cart and configuration reads now select `url` on every product image, and the widget reads
  select `url` on every widget image. `url` is the image's asset library URL and is `null` for an
  image outside the library. `parseContent` passes a widget's images through on `ContentType.images`
  (`fileName`, `url`, `largestSize`), an empty list when the widget has none.

  Breaking for TypeScript consumers, which is why this is a minor bump. Both changes correct types
  that were already wrong at runtime:

  - `ProductImageType.url` is now `url?: string | null`. It was typed `string`, but no query
    selected it, so it was always `undefined`, and the API answers `null` for an image outside the
    library.
  - `ContentImageType.largestSize` is now nullable. The API answers `null` for every asset library
    image.

  Additions: cart and configuration product images gain `url?: string | null`, `ContentImageType`
  gains `url?: string | null`, `ContentType` gains `images?: ContentImageType[]`, and `CheckoutStatus`
  is exported, so `CheckoutType.checkoutStatus` can be written outside the SDK.

  The packages are released as one fixed group, so all five take the minor bump.

## 0.11.5

### Patch Changes

- be83790: Read the fee of each payment option in the checkout.

  The checkout read (`checkout.get`) now selects `feeIncVat`, `feeExVat`, `feeIncVatFormatted`
  and `feeExVatFormatted` on every payment option. Before this, `feeIncVat` and `feeExVat` were typed
  but never fetched, so they were always `undefined`. `PaymentOptionType` gets
  `feeIncVatFormatted?: string` and `feeExVatFormatted?: string`.

## 0.11.4

### Patch Changes

- fc78192: Let one call set its own request timeout, or none.

  - A per-call `timeoutMs` of `0` in the request context now means no timeout for that call, instead of the client's limit. A positive value still takes precedence over the client's, and no value still uses it.
  - `checkout.createOrder` sends `0`: an order the merchant API places after the client gave up would otherwise read as failed.
  - `menu.get`, `area.get` and `page.get` take an optional third argument, `{ timeoutMs }` (`GeinsCallOptions`), passed in the request context.

## 0.11.3

### Patch Changes

- ed2ccf3: Keep the data the merchant API answers alongside a configuration error.

  A refused `updateCartItem` answers the cart's lines, unchanged, and a commit in a market of another
  currency than the session's answers the committed configuration without a price, both together
  with the error. `ConfigurationError` now carries that answer as `data`, parsed as the method
  answers it, and takes the method's answer type as a parameter: `ConfigurationError<TData>`, with
  `isConfigurationError<TData>()` to narrow to it. `providerErrors`, `providerCodes`,
  `providerCode` and `providerMessage` are unchanged, and so is `status` for a 2xx answer. A query
  whose non-2xx answer carries data now reports that status (for example 400) instead of none, as
  mutations already did. For an answer with errors and a 2xx status, the `cause` is an `ApolloError`
  built from those errors rather than the one Apollo threw; its message is the same.

  The configuration service reads every answer with Apollo's `errorPolicy: 'all'`, still without the
  cache, so nothing from an answer with errors is stored. `RequestOptions` takes an `errorPolicy`
  that `runQuery` and `runMutation` pass to Apollo; without it nothing changes.

  `ConfigurationErrorCode` gains `NotAvailable`, `InvalidProductReference`, `ProductNotFound` and
  `ConfigurationCurrencyMismatch`.

  A cart line's and an order row's `configuration`, as the cart service, `order.get` and the
  configuration service read it, now carries `committedConfigurationId`, `articleNumber`, `discountPercent` and `weightPerUnit` as
  optional fields of `CartItemConfigurationType`, each absent where the API answers none
  (`committedConfigurationId` always is on an order).

  An `OPTION` change in `ConfigurationChangeInputType` may leave out `instanceId`, and then acts on the
  option's only instance. It may leave out `selected` when it sends a `quantity` or a `lock` of `LOCK`
  or `UNLOCK`, as the API takes it.

## 0.11.2

### Patch Changes

- 5201759: Read each order row's configuration and product type in the order read.

  The order read (`order.get`) now selects, on each row, the line configuration through
  `OmsCartItemConfiguration` (`configurationId`, `configuration.summary` and the committed
  `configuration.sections`) and the product's `type`:

  ```graphql
  items {
    product {
      type
    }
  }
  ```

  `CartItemProductType` gets `type?: string`, the Geins product type (`product`, `configurable`).
  Only the order read selects it; every cart read leaves it `undefined`. A configured row is one
  whose `product.type` is `configurable`. Its `configuration` is `undefined` when the API could not
  read it from the provider, so never tell a configured row by its `configuration`. A row that is not
  configured reads `configuration` as `undefined` too. An order row has no committed id, so
  `configurationId` is `undefined` on every order row.

  On an account with CPQ, the order read now includes the configuration read from the provider, so
  it can take longer than before. There is no option to leave it out.

  `configuration.getOrderLines` is deprecated: it reads the same fields with a second
  `getOrderPublic` call. `configuration.getOrderLineChoices` is unchanged. This replaces the 0.11.1
  note that the order read stays on `configuration.getOrderLines`.

## 0.11.1

### Patch Changes

- 61c18de: Read each cart line's configuration in the cart and checkout reads.

  Every cart document of the cart service (`get`, `create`, `copy`, `complete`, `addItem`,
  `updateItem`, `addPackageItem`, `updatePackageItem`, `setMerchantData`, `setPromotionCode`,
  `setShippingFee`) and the checkout's cart (`checkout.get`, `createOrUpdateCheckout`) now select,
  on each line:

  ```graphql
  configurationId
  configuration {
    summary {
      label
      value
    }
  }
  ```

  through the new `OmsCartItemConfiguration` fragment. `CartItemType` has both as optional fields:
  `configurationId` and `configuration` (`CartItemConfigurationType`, `{ summary }`). A line that is
  not configured answers `null` for both, which parses to `undefined`. A configuration committed with
  an empty summary stays `{ summary: [] }`. A package entry from `groupCartItems` carries neither; each
  of its rows keeps its own.

  The order read (`order.get`) is unchanged: on an order, `configuration` is read from cpq with the
  order, so it stays with `configuration.getOrderLines`. This replaces the 0.11.0 note that the cart
  reads select no configuration.

- 4fdef7e: Read a configured line's committed sections, with names and prices, in the cart, checkout and order
  reads.

  The cart and checkout reads (through `OmsCartItemConfiguration`), the configured-line reads
  (`configuration.getCartLines`, `addCartItem`, `updateCartItem`) and the order reads
  (`configuration.getOrderLines`, `getOrderLineChoices`) now select `configuration.sections`, four
  levels deep, through the new `CpqCommittedSections` fragment:

  - a section: `id`, `name`, `sortIndex`, its variables, option groups and nested sections
  - an option group: `id`, `code`, `name`, `sortIndex`, its options and nested groups (three levels)
  - an option: `id`, `instanceId`, `articleNumber`, `name`, `quantity`, `unitPrice`,
    `discountPercent`. `unitPrice` is one of the option at commit, net of its own discount. Option
    prices need not add up to the line's price. The option's `product` is not selected: it is
    today's catalogue price, and it would be read for every option of every cart.
  - a variable: `id`, `name`, `sortIndex`, `valueType`, `value`, `unit`, `decimals`

  `sortIndex` is passed through, and members keep the order they arrive in. Sorting (nulls last) is
  the reader's job.

  `CartItemConfigurationType` (a cart line, a configured cart line and an order row) gets
  `sections?: CommittedConfigurationSectionType[]`, which is **absent** when the answer has `null`,
  for a configuration committed before cpq recorded its structure. `summary` is unchanged and is the
  fallback. `CommittedOrderLinesType` (`getOrderLineChoices`) **keeps** `sections: … | null`, as
  before. The two differ on purpose, so do not change one to match the other. The committed section,
  option group and variable types gain the fields above, and an option row is now
  `CommittedConfigurationOptionType`. The order summary (`order.get`) is unchanged.

## 0.11.0

### Minor Changes

- 626d8bb: Add the CPQ (configure, price, quote) area as `oms.configuration`.

  `ConfigurationService` covers the configuration session (`create`, `get`, `applyChanges`, `renew`,
  `commit`, `delete`, `reopenCartItem`), a configured cart line (`addCartItem`, `updateCartItem`,
  `getCartLines`) and an order's configured rows (`getOrderLines`, `getOrderLineChoices`). Every call
  runs without the Apollo cache, a mutation is never retried, and each call can take its own
  `timeoutMs`. A failure is a `ConfigurationError` that carries every provider error as sent
  (`providerErrors`, each with its `code` and `message`, plus `providerCodes`, `providerCode`,
  `providerMessage` and `status`), whether it arrives with a 2xx or a non-2xx answer. Recognise one
  with `isConfigurationError`: built for ES5, an `Error` subclass is a plain `Error` at run time, so
  `instanceof ConfigurationError` cannot tell.

  In `@geins/core`, a call's `requestOptions.context` now reaches the link chain. The timeout link
  reads a per-call `timeoutMs` there, and the retry link skips an operation whose context sets
  `retry: false`. Without them nothing changes.

  The CPQ area is not on the default merchant API endpoint yet; set `apiUrl` to an endpoint that
  serves it. The cart and order reads of the cart and order services are unchanged and select no
  configuration.

### Patch Changes

- 626d8bb: Stop server-side mutations from filling the Apollo cache.

  A mutation now uses the `fetchPolicy` its caller asks for (`no-cache` or `network-only`).
  With nothing asked, it is `no-cache` on the server, as queries already are, and `network-only`
  in the browser as before. Until now every mutation ran `network-only`, so on a server each cart,
  checkout and CRM mutation wrote its result into the shared client's cache, and nothing evicted it.

  Browser change: the cart and checkout services already ask for `no-cache`, so their mutations in
  the browser no longer write to the cache either. Their queries were already `no-cache`, so nothing
  read those writes.

## 0.10.5

### Patch Changes

- 2998e4b: Add an optional `apiUrl` to `GeinsSettings` for the merchant API GraphQL endpoint.

  It defaults to `https://merchantapi.geins.io/graphql`, so nothing changes unless
  it is set. When set, every GraphQL call (core, channel, CMS, CRM, OMS) goes to
  that URL. `buildEndpoints` takes it as an optional fourth argument.

  Known limit: only the GraphQL endpoint moves. Sign-in (`/auth/sign`) and
  redirect history (`/redirect/urlhistory`, `/redirect/aliashistory`) stay on
  the default host.

## 0.10.4

### Patch Changes

- b5af815: Add native customerOrderNumber and goodsLabel fields to checkout input and order output (types, GraphQL selections, parsers).

## 0.10.3

### Patch Changes

- 08a2175: Surface `availableChannels` on the user response from `crm.user.get()`.

  The merchant API exposes `UserType.availableChannels` returning the channels
  a buyer is authorized to use, with the markets allowed per channel and each
  market's currency. Storefronts need this on login to switch the active
  market to one the buyer is permitted on. Passing a channel or market the
  buyer is not allowed to use can return empty or invalid catalog responses,
  which is the failure mode B2B portals were hitting when the active market
  mismatched the company's pricelist currency.

  The user GraphQL fragment now selects:

  ```graphql
  availableChannels {
    channelId
    availableMarkets {
      id
      alias
      currency { code }
    }
  }
  ```

  `UserChannelType` is added to the schema and `availableChannels` is
  exposed on `GeinsUserTypeType` via the generated types.

## 0.10.2

### Patch Changes

- fd50607: Route `userToken` through every checkout mutation so the Merchant API
  receives the `Authorization: Bearer ...` header on `placeOrder`,
  `get`, `validate`, `validateOrder`, and `summary`.

  Checkout methods previously spread the `RequestContext` straight into
  GraphQL variables. `createVariables` strips `userToken` (it is an auth
  concern, not a GraphQL field), but checkout methods never re-attached
  it to the request options, so checkout mutations including `placeOrder`
  ran unauthenticated even when callers supplied a userToken. This left
  Geins unable to identify the buyer for user-scoped behaviour the
  checkout pipeline relies on (CRM price lists, restricted product
  access, etc), and orders fell back to anonymous pricing on the order
  line even though the cart line was correct.

  Checkout methods now build their options through a `buildOptions`
  helper that mirrors the one introduced for cart in
  `fix(oms): route userToken through cart mutations`: it extracts the
  userToken and attaches it to the top-level `userToken` option (where
  the API client picks it up for the Authorization header) while merging
  the remaining context fields into the variables. Affected methods:
  `get`, `validate`, `validateOrder`, `createOrder` (the `placeOrder`
  GraphQL mutation), `summary`.

## 0.10.1

### Patch Changes

- 4064242: Route `userToken` through cart mutations so the Merchant API receives the
  `Authorization: Bearer ...` header on every cart operation.

  Cart methods previously spread the `RequestContext` straight into GraphQL
  variables. `createVariables` strips `userToken` (it is an auth concern, not a
  GraphQL field), but cart methods never re-attached it to the request options,
  so cart mutations ran unauthenticated even when callers supplied a userToken.
  This left Geins unable to identify the buyer for any user-scoped behaviour the
  cart pipeline relies on (price lists, restricted product access, etc).

  Cart methods now build their options through a small `buildOptions` helper that
  mirrors `createQueryOptions` from `BaseApiService`: it extracts the userToken
  and attaches it to the top-level `userToken` option (where the API client picks
  it up for the Authorization header) while merging the remaining context fields
  into the variables. Affected methods: `create`, `get`, `complete`, `copy`,
  `addItem`, `updateItem`, `deleteItem`, `addPackageItem`, `updatePackageItem`,
  `setPromotionCode`, `removePromotionCode`, `setShippingFee`, `setMerchantData`.

## 0.10.0

### Minor Changes

- 52fe9cf: Replace FavoritesSession with unified ListsSession for product lists and favorites management

### Patch Changes

- f4cef4e: Add RequestContext for per-request locale/market overrides

  All service methods across OMS (cart, checkout, orders), CMS (menus, content areas, pages), and CRM (users, password reset, user orders) now accept an optional `requestContext` parameter. This allows multi-tenant server-side applications to override the SDK instance's default `languageId`, `marketId`, and `channelId` on a per-request basis.

  **Non-breaking change** — the `requestContext` parameter is optional on all methods. Existing consumers require zero changes.

  ```typescript
  import type { RequestContext } from '@geins/types';

  // Override locale for this specific request
  const ctx: RequestContext = { languageId: 'sv-SE', marketId: 'se' };
  await oms.cart.addItem(cartId, item, ctx);
  await oms.checkout.createOrder(options, ctx);
  await cms.menu.get('main', ctx);
  ```

- a40809f: Add optional userToken to RequestContext for authenticated requests (e.g. CMS preview)

## 0.9.0

### Minor Changes

- ff69ffa: Replace FavoritesSession with unified ListsSession for product lists and favorites management

### Patch Changes

- ff69ffa: Add RequestContext for per-request locale/market overrides

  All service methods across OMS (cart, checkout, orders), CMS (menus, content areas, pages), and CRM (users, password reset, user orders) now accept an optional `requestContext` parameter. This allows multi-tenant server-side applications to override the SDK instance's default `languageId`, `marketId`, and `channelId` on a per-request basis.

  **Non-breaking change** — the `requestContext` parameter is optional on all methods. Existing consumers require zero changes.

  ```typescript
  import type { RequestContext } from '@geins/types';

  // Override locale for this specific request
  const ctx: RequestContext = { languageId: 'sv-SE', marketId: 'se' };
  await oms.cart.addItem(cartId, item, ctx);
  await oms.checkout.createOrder(options, ctx);
  await cms.menu.get('main', ctx);
  ```

## 0.8.0

### Minor Changes

- 7f188b8: Replace FavoritesSession with unified ListsSession for product lists and favorites management

## 0.7.0

### Minor Changes

- 27e45c5: Add FavoritesSession to @geins/crm for client-side favorites management with storage persistence and event emission

## 0.6.2

### Patch Changes

- 2759afa: Add 'pagewidget' to GeinsImageType for CMS widget images

## 0.6.1

### Patch Changes

- bf45029: Add image CDN utilities: `GEINS_IMAGE_FOLDER` constants, `GeinsImageType` type, and URL builder functions (`buildGeinsImageUrl`, `buildGeinsRawUrl`, `buildGeinsThumbnailUrl`).

## 0.6.0

### Minor Changes

- d2e6dc5: Stateless SDK refactor, production hardening, and session layer

  **Stateless core refactor:**

  - `CartService` rewritten as fully stateless — every method takes a `cartId` parameter and returns the full `CartType`. No stored cart ID, no cookies, no in-memory cache.
  - `AuthClient` made stateless — no cookie reads/writes, no stored tokens. All auth state flows through method parameters.
  - `GeinsCRM` made stateless — removed `setAuthTokens()`, `clearAuthAndUser()`, `spoofUser()`. Auth interface methods now require explicit token parameters.
  - `UserService` methods now require `userToken` parameter instead of reading from instance state.
  - `GeinsOMS` simplified — removed `RuntimeContext` dependency.
  - Removed ~1,400 lines of cookie management, instance state, and side-effect code from core services.

  **Typed error hierarchy:**

  - `GeinsError` base class with `GeinsErrorCode` enum (16 error codes)
  - Domain errors: `AuthError`, `TokenExpiredError`, `TokenRefreshError`, `CartError`, `CheckoutError`, `OrderError`
  - Network errors: `NetworkRequestError`, `TimeoutError`, `RateLimitError`, `RetryExhaustedError`
  - All `throw new Error()` replaced with typed SDK errors across all packages

  **Pluggable storage:**

  - `StorageInterface` abstraction replacing hardcoded `CookieService` in sessions
  - `CookieStorageAdapter` (default browser), `MemoryStorage` (tests/server)
  - Constants renamed: `AUTH_COOKIES` → `AUTH_STORAGE_KEYS`, `CART_COOKIES` → `CART_STORAGE_KEYS`

  **CrmSession improvements:**

  - Auto token refresh with JWT expiry check (no network call)
  - Refresh deduplication — concurrent calls share a single API request
  - Cross-tab token sync via `BroadcastChannel`
  - Auth state events: `USER_LOGIN`, `USER_LOGOUT`, `SESSION_REFRESH`, `SESSION_EXPIRED`

  **CartSession improvements:**

  - Cart events: `CART_ADD`, `CART_REMOVE`, `CART_UPDATE`, `CART_CLEAR`
  - `CartSession.associateUser()` for linking anonymous carts to users after login
  - Cart operations wrapped in typed `CartError`

  **API surface cleanup:**

  - Replaced `export *` barrels with explicit named exports in `@geins/core`
  - Removed ~30 internal symbols from public API (stores, link factories, internal services)
  - `@geins/crm` exports only `GeinsCRM` and `CrmSession` (auth internals no longer public)

  **Init pattern standardization:**

  - All domain packages (`GeinsCMS`, `GeinsCRM`, `GeinsOMS`) use lazy getter pattern for service initialization
  - All domain packages implement `destroy()` lifecycle method for cleanup

  **Package structure:**

  - Domain packages declare `@geins/core` as `peerDependency` instead of regular dependency
  - Standardized Rollup configs across all packages (shared structure, terser, externals)

  **Test infrastructure:**

  - Split test configs: `jest.config.unit.js` (no env vars needed) and `jest.config.integration.js`
  - Added coverage collection with `coverageThreshold` enforcement
  - Added unit tests for parsers (cart, checkout, order, shared, content, channel) and services
  - JSDoc added to all exported functions and classes

  **Documentation:**

  - New error handling guide (`guide/error-handling.md`)
  - New TypeScript usage guide (`guide/typescript.md`)

  **Breaking changes:**

  - `CartService` methods now require `cartId` parameter (no implicit cookie reads)
  - `AuthClient.refresh()` and `getUser()` require `refreshToken` parameter
  - `GeinsCRM.auth` interface methods require explicit token parameters
  - `UserService.get()` / `create()` / `update()` require `userToken` parameter
  - `AUTH_COOKIES` → `AUTH_STORAGE_KEYS`, `CART_COOKIES` → `CART_STORAGE_KEYS`
  - `AUTH_COOKIES_MAX_AGE` → `AUTH_STORAGE_MAX_AGE`, `CART_COOKIES_MAX_AGE` → `CART_STORAGE_MAX_AGE`
  - `CrmSession` / `CartSession` constructors accept optional options objects
  - `CheckoutError` extends `GeinsError` instead of `Error` (still `instanceof Error`)
  - Auth internals (`AuthService`, `AuthClient`, `authHelpers`) no longer exported from `@geins/crm`
  - `@geins/core` barrel no longer exports internal stores, link factories, or utility classes

## 0.5.1

### Patch Changes

- d6e1de5: SDK hardening: server-aware fetch policy, per-operation token override, fetch timeouts, error context preservation, GraphQLService error propagation, operator precedence fix, JWT decode security warnings
- Updated dependencies [d6e1de5]
  - @geins/core@0.5.1

## 0.5.0

### Minor Changes

- f7d750a: Updates for geins-checkout
- 9d8fec2: Docs
- f2aec68: Fixes for geins-checkout
- 0.5.0 release

### Patch Changes

- Updated dependencies [f7d750a]
- Updated dependencies [9d8fec2]
- Updated dependencies [f2aec68]
- Updated dependencies
  - @geins/core@0.5.0

## 0.4.3

### Patch Changes

- b28b7d7: Added interactivity to docs
- Updated dependencies [b28b7d7]
  - @geins/core@0.4.3

## 0.4.2-canary-f89b9fa822bf743ef392241754ecc42bf3175823

### Patch Changes

- ff99952: patch eventservice
- f89b9fa: Replaced node-cache and added destory() to baseService
- Updated dependencies [ff99952]
- Updated dependencies [f89b9fa]
  - @geins/core@0.4.2-canary-f89b9fa822bf743ef392241754ecc42bf3175823

## 0.4.1

### Patch Changes

- 8510539: refactor of checkout
- Updated dependencies [8510539]
  - @geins/core@0.4.1

## 0.4.0

### Minor Changes

- d623a63: oms package final

### Patch Changes

- Updated dependencies [d623a63]
  - @geins/core@0.4.0

## 0.3.10-canary-9e45fd154702919aa27d04abc76e4e7d581975ff

### Patch Changes

- 15537bf: added docs and fixed up types
- 3e745f6: jwt token update
- c93670a: release
- 9e45fd1: pkg
- 37d6ca3: next
- f3ed786: next rel
- Updated dependencies [15537bf]
- Updated dependencies [3e745f6]
- Updated dependencies [c93670a]
- Updated dependencies [9e45fd1]
- Updated dependencies [37d6ca3]
- Updated dependencies [f3ed786]
  - @geins/core@0.3.10-canary-9e45fd154702919aa27d04abc76e4e7d581975ff

## 0.3.10-canary-041e5f03d0f47a30733c0c2fba70ccb3dba3e26b

### Patch Changes

- 041e5f0: shipping fixed
- Updated dependencies [041e5f0]
  - @geins/core@0.3.10-canary-041e5f03d0f47a30733c0c2fba70ccb3dba3e26b

<<<<<<< HEAD

## 0.3.10-canary-b4f384b9deaf8c6c36d7279cdb6a62d1dc40d78e

### Patch Changes

- docs
- Updated dependencies
  - @geins/core@0.3.10-canary-b4f384b9deaf8c6c36d7279cdb6a62d1dc40d78e

## 0.3.10-canary-b4f384b9deaf8c6c36d7279cdb6a62d1dc40d78e

=======

## 0.3.10-canary-a231b735f9866e06454595f24a08fc6b6c352bc4

> > > > > > > 5516347da530cf07ac1dead6be1323755f456167

### Patch Changes

- b4f384b: add checkout features
- Updated dependencies [b4f384b]
  <<<<<<< HEAD
  - @geins/core@0.3.10-canary-b4f384b9deaf8c6c36d7279cdb6a62d1dc40d78e

## 0.3.10-canary-9566e63dbbf7d2ef3cd4faef831e0343f15a3121

### Patch Changes

- docs
- Updated dependencies
  - # @geins/core@0.3.10-canary-9566e63dbbf7d2ef3cd4faef831e0343f15a3121
  - @geins/core@0.3.10-canary-a231b735f9866e06454595f24a08fc6b6c352bc4
    > > > > > > > 5516347da530cf07ac1dead6be1323755f456167

## 0.3.9

### Patch Changes

- 7394055: cart added
- Updated dependencies [7394055]
  - @geins/core@0.3.9

## 0.3.9-canary-dfd2af2585c08c969e5961c149739a9b0213095f

### Patch Changes

- rel
- Updated dependencies
  - @geins/core@0.3.9-canary-dfd2af2585c08c969e5961c149739a9b0213095f
