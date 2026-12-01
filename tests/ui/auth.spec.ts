import { expect, test } from '../../fixtures/test';
import { AccountPage } from '../../pages/AccountPage';
import { LoginPage } from '../../pages/LoginPage';

test('valid login shows the account page and user name', async ({ page, registeredUser }) => {
  const { user } = registeredUser;
  const login = new LoginPage(page);
  const account = new AccountPage(page);

  await login.open();
  await login.login(user.email, user.password);

  await expect(page).toHaveURL(/\/account$/);
  await expect(account.title).toHaveText('My account');
  await expect(account.nav.userMenu).toContainText(`${user.first_name} ${user.last_name}`);
});

test('wrong password shows an error and keeps the login page open', async ({ page, registeredUser }) => {
  const { user } = registeredUser;
  const login = new LoginPage(page);

  await login.open();
  await login.login(user.email, `${user.password}x`);

  await expect(login.loginError).toHaveText('Invalid email or password');
  await expect(page).toHaveURL(/\/auth\/login$/);
});

test('empty login shows both required field errors', async ({ page }) => {
  const login = new LoginPage(page);

  await login.open();
  await login.submit();

  await expect(login.emailError).toHaveText('Email is required');
  await expect(login.passwordError).toHaveText('Password is required');
});
