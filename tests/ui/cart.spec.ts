import { expect, test } from '../../fixtures/test';
import { CartPage } from '../../pages/CartPage';
import { ProductPage } from '../../pages/ProductPage';
import { formatUsd, toCents } from '../../test-data/money';

test('updates guest cart quantities and totals when products are added, changed, and removed', async ({ page, orderableProducts }) => {
  expect(orderableProducts.length).toBeGreaterThanOrEqual(2);
  const [productA, productB] = orderableProducts;

  const product = new ProductPage(page);
  const cart = new CartPage(page);
  const unitCentsA = toCents(productA.price);
  const unitCentsB = toCents(productB.price);
  const initialQuantityA = 2;
  const quantityB = 1;
  const updatedQuantityA = 3;

  await product.open(productA.id);
  await expect(product.name).toHaveText(productA.name);
  await product.increaseQuantity();
  await expect(product.quantity).toHaveValue(String(initialQuantityA));
  await product.addToCart();
  await expect(product.addedToast).toBeVisible();
  await expect(product.cartQuantity).toHaveText(String(initialQuantityA));

  await product.open(productB.id);
  await expect(product.name).toHaveText(productB.name);
  await expect(product.quantity).toHaveValue(String(quantityB));
  await product.addToCart();
  await expect(product.cartQuantity).toHaveText(String(initialQuantityA + quantityB));

  await product.cartLink.click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(cart.rows).toHaveCount(2);
  const rowA = cart.rowFor(productA.name);
  const rowB = cart.rowFor(productB.name);
  const quantityInputA = cart.quantityInput(rowA);
  const initialLineA = unitCentsA * initialQuantityA;
  const lineB = unitCentsB * quantityB;

  await expect(quantityInputA).toHaveValue(String(initialQuantityA));
  await expect(cart.quantityInput(rowB)).toHaveValue(String(quantityB));
  await expect(cart.unitPrice(rowA)).toHaveText(formatUsd(unitCentsA));
  await expect(cart.unitPrice(rowB)).toHaveText(formatUsd(unitCentsB));
  await expect(cart.lineTotal(rowA)).toHaveText(formatUsd(initialLineA));
  await expect(cart.lineTotal(rowB)).toHaveText(formatUsd(lineB));
  await expect(cart.cartTotal).toHaveText(formatUsd(initialLineA + lineB));

  await quantityInputA.fill(String(updatedQuantityA));
  await quantityInputA.press('Tab');
  const updatedLineA = unitCentsA * updatedQuantityA;
  await expect(cart.lineTotal(rowA)).toHaveText(formatUsd(updatedLineA));
  await expect(quantityInputA).toHaveValue(String(updatedQuantityA));
  await expect(cart.cartTotal).toHaveText(formatUsd(updatedLineA + lineB));

  await page.reload();
  await expect(cart.rows).toHaveCount(2);
  await expect(quantityInputA).toHaveValue(String(updatedQuantityA));
  await expect(cart.quantityInput(rowB)).toHaveValue(String(quantityB));
  await expect(cart.lineTotal(rowA)).toHaveText(formatUsd(updatedLineA));
  await expect(cart.lineTotal(rowB)).toHaveText(formatUsd(lineB));
  await expect(cart.cartTotal).toHaveText(formatUsd(updatedLineA + lineB));

  await cart.removeButton(rowB).click();
  await expect(rowB).toHaveCount(0);
  await expect(cart.rows).toHaveCount(1);
  await expect(cart.lineTotal(rowA)).toHaveText(formatUsd(updatedLineA));
  await expect(cart.cartTotal).toHaveText(formatUsd(updatedLineA));

  await page.reload();
  await expect(cart.rows).toHaveCount(1);
  await expect(rowB).toHaveCount(0);
  await expect(quantityInputA).toHaveValue(String(updatedQuantityA));
  await expect(cart.lineTotal(rowA)).toHaveText(formatUsd(updatedLineA));
  await expect(cart.cartTotal).toHaveText(formatUsd(updatedLineA));
});
