import type { AnySchemaObject } from 'ajv';

const string = { type: 'string' };
const number = { type: 'number' };
const integer = { type: 'integer' };
const boolean = { type: 'boolean' };
const nullValue = { type: 'null' };
const nullableNumber = { type: ['number', 'null'] };
const nullableInteger = { type: ['integer', 'null'] };

function object(properties: Record<string, AnySchemaObject>): AnySchemaObject {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: true,
  };
}

const categoryFields = { id: string, name: string, slug: string };
const productFields = {
  id: string,
  name: string,
  description: string,
  co2_rating: string,
  price: { type: 'number', minimum: 0 },
  is_location_offer: boolean,
  is_rental: boolean,
  in_stock: boolean,
  is_eco_friendly: boolean,
  category: object(categoryFields),
  brand: object({ id: string, name: string }),
  product_image: { type: 'object' },
};

export const productSchema = object(productFields);
export const productDetailSchema = object({ ...productFields, specs: { type: 'array' } });

export const productPageSchema = object({
  current_page: integer,
  last_page: integer,
  per_page: integer,
  total: integer,
  from: nullableInteger,
  to: nullableInteger,
  data: { type: 'array', items: productSchema },
});

export const cartSchema = object({
  id: string,
  additional_discount_percentage: nullableNumber,
  lat: nullableNumber,
  lng: nullableNumber,
  cart_items: {
    type: 'array',
    items: object({
      id: string,
      cart_id: string,
      product_id: string,
      quantity: { type: 'integer', minimum: 1 },
      discount_percentage: nullableNumber,
      product: object({ id: string, name: string, price: number }),
    }),
  },
});

export const categoryTreeSchema: AnySchemaObject = {
  type: 'array',
  items: object({
    ...categoryFields,
    parent_id: nullValue,
    sub_categories: {
      type: 'array',
      items: object({ ...categoryFields, parent_id: string }),
    },
  }),
};

export const userSchema = object({
  id: string,
  first_name: string,
  last_name: string,
  email: { type: 'string', format: 'email' },
});

export const errorSchema = object({ message: string });
