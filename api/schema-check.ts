import Ajv, { type AnySchemaObject } from 'ajv';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

export function expectToMatchSchema(body: unknown, schema: AnySchemaObject, label: string): void {
  const validate = ajv.compile(schema);
  if (validate(body)) return;

  const failures = (validate.errors ?? []).map(({ instancePath, keyword, message, params }) => {
    let path = instancePath;
    // Ajv reports a missing property at its parent's path, so append the property name.
    if (keyword === 'required') {
      const property = String(params.missingProperty);
      // JSON Pointer escaping (RFC 6901): "~" becomes "~0" first, then "/" becomes "~1".
      const escapedProperty = property.replace(/~/g, '~0').replace(/\//g, '~1');
      path = `${instancePath}/${escapedProperty}`;
    }
    return `${path || '/'} ${message}`;
  });
  throw new Error(`${label} did not match its JSON schema:\n${failures.join('\n')}`);
}
