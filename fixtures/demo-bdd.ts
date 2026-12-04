import { test as base } from '../demo-app/node_modules/playwright-bdd';
import { ShipmentsPage } from '../pages/demo/ShipmentsPage';

export const test = base.extend<{ shipments: ShipmentsPage }>({
  shipments: async ({ page }, use) => use(new ShipmentsPage(page)),
});
