import Ajv, { type AnySchemaObject } from 'ajv';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

export function expectToMatchSchema(body: unknown, schema: AnySchemaObject, label: string): void {
  const validate = ajv.compile(schema);
  if (validate(body)) return;

  const failures = (validate.errors ?? []).map(({ instancePath, keyword, message, params }) => {
    let path = instancePath;
    if (keyword === 'required') {
      const missingProperty = String(params.missingProperty).replace(/~/g, '~0').replace(/\//g, '~1');
      path = `${instancePath}/${missingProperty}`;
    }
    return `${path || '/'} ${message}`;
  });
  throw new Error(`${label} did not match its JSON schema:\n${failures.join('\n')}`);
}
