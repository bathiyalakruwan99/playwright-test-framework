import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const input = process.argv[2] ?? 'test-results/demo-results.json';
const output = process.argv[3] ?? 'test-results/classified.json';
const report = JSON.parse(await readFile(input, 'utf8'));
if (!Array.isArray(report.suites)) throw new Error('Expected a Playwright JSON report with suites');

function classify(message, status) {
  if (/strict mode violation|locator\.|waiting for (?:getBy|locator\()|resolved to \d+ elements/i.test(message)) return 'test';
  if (status === 'timedOut' || status === 'interrupted' ||
      /time(?:d\s*out|out)|ECONNREFUSED|ERR_CONNECTION_REFUSED|browserType\.launch/i.test(message)) return 'environment';
  if (/expect\(|assertion|expected:|toHaveStatusCode/i.test(message)) return 'product';
  return 'test';
}

const failures = [];
function visit(suite, path = []) {
  const titles = [...path, suite.title];
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      if (test.status !== 'unexpected') continue;
      const result = test.results.findLast(r => r.status !== 'skipped') ?? {};
      const errors = result.errors?.length ? result.errors : [result.error ?? {}];
      const message = stripVTControlCharacters(errors.map(e => e.message ?? e.value ?? '').join('\n'));
      failures.push({ id: spec.id, project: test.projectName, file: spec.file, line: spec.line,
        title: [...titles, spec.title].filter(Boolean).join(' › '),
        category: classify(message, result.status), message });
    }
  }
  for (const child of suite.suites ?? []) visit(child, titles);
}
for (const suite of report.suites) visit(suite);
await mkdir(dirname(output), { recursive: true });
await writeFile(output, JSON.stringify({ failures, errors: report.errors ?? [] }, null, 2) + '\n');
console.log(`Classified ${failures.length} failed tests in ${output}`);
