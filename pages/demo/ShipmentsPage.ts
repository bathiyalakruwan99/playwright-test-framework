import { expect, type Page } from '@playwright/test';
import { password, payload, tenants, type Role } from '../../fixtures/demo';
export class ShipmentsPage {
  constructor(readonly page: Page) {}
  async login(role: Role) {
    await this.page.goto('/login');
    await this.page.getByLabel('Email').fill(`${role}@${tenants[0]}.example.test`);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
    await expect(this.page.getByRole('heading', { name: 'Shipments', exact: true })).toBeVisible();
  }
  async create() {
    const { reference, destination, weightKg } = payload();
    await this.page.getByRole('link', { name: 'Create shipment' }).click();
    await this.page.getByLabel('Reference').fill(reference);
    await this.page.getByLabel('Destination').selectOption(destination);
    await this.page.getByLabel('Weight (kg)').fill(String(weightKg));
    await this.page.getByRole('button', { name: 'Create shipment' }).click();
    await expect(this.page.getByRole('heading', { name: reference })).toBeVisible();
  }
  async assign() {
    await this.page.getByRole('button', { name: 'Assign vehicle' }).click();
    await this.expectStatus('ASSIGNED');
  }
  async changeStatus(value: string) {
    await this.page.getByLabel('New status').selectOption(value);
    await this.page.getByRole('button', { name: 'Change status' }).click();
    await this.expectStatus(value);
  }
  async complete(task: string) {
    await this.page.getByRole('button', { name: 'Complete ' + task }).click();
    await expect(this.page.getByText(task + ' · DONE', { exact: true })).toBeVisible();
  }
  async expectStatus(value: string) {
    await expect(this.page.getByLabel('Shipment status')).toHaveText(value);
  }
  async openCreationDirectly() {
    return this.page.goto('/shipments/new');
  }
  async expectForbidden() {
    await expect(this.page.getByRole('heading', { name: 'FORBIDDEN' })).toBeVisible();
  }
}
