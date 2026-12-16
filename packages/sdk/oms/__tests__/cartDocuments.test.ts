import { readFileSync } from 'fs';
import {
  buildSchema,
  parse,
  validate,
  visit,
  type DocumentNode,
  type FieldNode,
  type FragmentDefinitionNode,
  type SelectionSetNode,
} from 'graphql';
import { join } from 'path';
import checkoutQuery from '../src/graphql/checkout/get.gql';
import { queries } from '../src/graphql/queries';

const schema = buildSchema(readFileSync(join(__dirname, '../../../../schemas/schema.graphql'), 'utf8'));

// Typed as a string for the build; the jest transform hands over the parsed document.
function toDocument(source: string | DocumentNode): DocumentNode {
  return typeof source === 'string' ? parse(source) : source;
}

const documents: [string, DocumentNode][] = [
  ...Object.entries(queries).map(([name, source]): [string, DocumentNode] => [name, toDocument(source)]),
  ['checkoutQuery', toDocument(checkoutQuery)],
];

function fragmentNames(document: DocumentNode): string[] {
  return document.definitions.flatMap((d) => (d.kind === 'FragmentDefinition' ? [d.name.value] : []));
}

describe('graphql documents', () => {
  it.each(documents)('%s validates against the schema', (_name, document) => {
    expect(validate(schema, document)).toEqual([]);
  });

  it('fails validation on a field the schema does not have', () => {
    const document = parse('query { getCart { items { configurationIdd } } }');
    expect(validate(schema, document)).not.toEqual([]);
  });

  const cartDocuments = documents.filter(([, document]) => fragmentNames(document).includes('OmsCart'));

  it('covers every document that reads a cart', () => {
    expect(cartDocuments.map(([name]) => name).sort()).toEqual(
      [
        'cartAddItem',
        'cartAddPackageItem',
        'cartComplete',
        'cartCopy',
        'cartCreate',
        'cartGet',
        'cartSetMerchantData',
        'cartSetPromotionCode',
        'cartSetShippingFee',
        'cartUpdateItem',
        'cartUpdatePackageItem',
        'checkoutCreate',
        'checkoutQuery',
        'orderGet',
      ].sort(),
    );
  });

  it.each(cartDocuments)('%s selects the line configuration', (_name, document) => {
    expect(fragmentNames(document)).toContain('OmsCartItemConfiguration');
  });

  function selectsProductType(document: DocumentNode): boolean {
    let found = false;
    visit(document, {
      Field(node) {
        if (node.name.value !== 'product') return;
        found ||= !!node.selectionSet?.selections.some((s) => s.kind === 'Field' && s.name.value === 'type');
      },
    });
    return found;
  }

  // The order read is where a configurable row is told from a plain one.
  it.each(cartDocuments)('%s selects the product type only on an order', (name, document) => {
    expect(selectsProductType(document)).toBe(name === 'orderGet');
  });

  const configuredLineDocuments = [
    ...cartDocuments.map(([name]) => name),
    'configurationAddCartItem',
    'configurationUpdateCartItem',
    'configurationGetCartLines',
    'configurationGetOrderLines',
    'configurationGetOrderLineChoices',
  ];

  it.each(documents)(
    '%s selects the committed sections only where it reads a configured line',
    (name, document) => {
      expect(fragmentNames(document).includes('CpqCommittedSections')).toBe(
        configuredLineDocuments.includes(name),
      );
    },
  );

  // The choices read selects only the committed structure.
  const lineConfigurationDocuments = documents.filter(
    ([name]) => configuredLineDocuments.includes(name) && name !== 'configurationGetOrderLineChoices',
  );

  function configurationSelections(document: DocumentNode): string[][] {
    const selections: string[][] = [];
    visit(document, {
      Field(node) {
        if (node.name.value !== 'configuration') return;
        selections.push(
          (node.selectionSet?.selections ?? []).flatMap((s) => (s.kind === 'Field' ? [s.name.value] : [])),
        );
      },
    });
    return selections;
  }

  it.each(lineConfigurationDocuments)(
    '%s selects the committed fields of a line configuration',
    (_name, document) => {
      const selections = configurationSelections(document);
      expect(selections.length).toBeGreaterThan(0);
      for (const fields of selections) {
        expect(fields).toEqual(
          expect.arrayContaining([
            'committedConfigurationId',
            'articleNumber',
            'discountPercent',
            'weightPerUnit',
          ]),
        );
      }
    },
  );

  function fragment(name: string): FragmentDefinitionNode {
    const document = toDocument(queries.configurationGetOrderLines);
    const found = document.definitions.find(
      (d): d is FragmentDefinitionNode => d.kind === 'FragmentDefinition' && d.name.value === name,
    );
    if (!found) throw new Error(`no fragment ${name}`);
    return found;
  }

  function depthOf(node: { selectionSet?: SelectionSetNode }, field: string): number {
    const child = node.selectionSet?.selections.find(
      (s): s is FieldNode => s.kind === 'Field' && s.name.value === field,
    );
    return child ? 1 + depthOf(child, field) : 0;
  }

  it('walks sections four levels deep', () => {
    expect(depthOf(fragment('CpqCommittedSections'), 'sections')).toBe(4);
  });

  // `product` is today's catalogue price, read for every option of the cart.
  it('selects no product on a committed option', () => {
    const fields = fragment('CpqCommittedOption').selectionSet.selections.map((s) =>
      s.kind === 'Field' ? s.name.value : s.kind,
    );
    expect(fields).toEqual(expect.arrayContaining(['name', 'quantity', 'unitPrice']));
    expect(fields).not.toContain('product');
  });

  function configurationFragmentFields(name: string): string[] {
    const document = toDocument(queries.configurationGet);
    const found = document.definitions.find(
      (d): d is FragmentDefinitionNode => d.kind === 'FragmentDefinition' && d.name.value === name,
    );
    if (!found) throw new Error(`no fragment ${name}`);
    return found.selectionSet.selections.flatMap((s) => (s.kind === 'Field' ? [s.name.value] : []));
  }

  it("selects whether an option's quantity can be changed on the option", () => {
    expect(configurationFragmentFields('CpqOption')).toEqual(
      expect.arrayContaining(['minQuantity', 'maxQuantity', 'quantityEditable']),
    );
  });

  // Deprecated on the group; selecting them blocks their removal from the API.
  it('selects no quantity fields on an option group', () => {
    const fields = configurationFragmentFields('CpqGroupFields');
    expect(fields).not.toContain('quantityEditable');
    expect(fields).not.toContain('minQuantity');
    expect(fields).not.toContain('maxQuantity');
  });

  it('selects who the order is attributed to on the order read', () => {
    const selections: string[][] = [];
    visit(toDocument(queries.orderGet), {
      Field(node) {
        if (node.name.value !== 'sales') return;
        selections.push(
          (node.selectionSet?.selections ?? []).flatMap((s) => (s.kind === 'Field' ? [s.name.value] : [])),
        );
      },
    });
    expect(selections).toEqual([['repId', 'repName', 'organizationId', 'organizationName', 'districtId']]);
  });

  const checkoutDocuments = documents.filter(([, document]) =>
    fragmentNames(document).includes('OmsCheckout'),
  );

  function paymentOptionSelections(document: DocumentNode): string[][] {
    const selections: string[][] = [];
    visit(document, {
      Field(node) {
        if (node.name.value !== 'paymentOptions') return;
        selections.push(
          (node.selectionSet?.selections ?? []).flatMap((s) => (s.kind === 'Field' ? [s.name.value] : [])),
        );
      },
    });
    return selections;
  }

  it('covers every document that reads a checkout', () => {
    expect(checkoutDocuments.map(([name]) => name)).toEqual(['checkoutCreate']);
  });

  it.each(checkoutDocuments)('%s selects the fee of every payment option', (_name, document) => {
    const selections = paymentOptionSelections(document);
    expect(selections).toHaveLength(1);
    expect(selections[0]).toEqual(
      expect.arrayContaining(['feeIncVat', 'feeExVat', 'feeIncVatFormatted', 'feeExVatFormatted']),
    );
  });
});
