import { createBdd } from '../../demo-app/node_modules/playwright-bdd';
import { test } from '../../fixtures/demo-bdd';
const { Given, When, Then } = createBdd(test);
Given('a dispatcher has signed in', async ({ shipments }) => shipments.login('dispatcher'));
Given('a viewer has signed in', async ({ shipments }) => shipments.login('viewer'));
When('they create a shipment and assign its vehicle', async ({ shipments }) => {
  await shipments.create();
  await shipments.assign();
});
When('they plan the route and start transit', async ({ shipments }) => {
  await shipments.changeStatus('ROUTE_PLANNED');
  await shipments.changeStatus('IN_TRANSIT');
});
When('they complete loading, transit and unloading in order', async ({ shipments }) => {
  for (const task of ['LOADING', 'TRANSIT', 'UNLOADING']) await shipments.complete(task);
});
Then('the shipment is delivered', async ({ shipments }) => shipments.expectStatus('DELIVERED'));
When('they open the shipment creation URL', async ({ shipments }) => { await shipments.openCreationDirectly(); });
Then('they see a permission denial', async ({ shipments }) => shipments.expectForbidden());
