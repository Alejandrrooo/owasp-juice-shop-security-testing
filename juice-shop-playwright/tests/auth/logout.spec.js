import { test, expect } from '@playwright/test';
import { goToRegister } from '../helpers/goToRegister';
import { generateUser } from '../utils/dataGenerator';
import { doRegistration} from '../helpers/doRegister';

test ('logout', async ({page}) =>{
    const user = generateUser();

    await goToRegister(page);
    await doRegistration(page,user);

    const enter_email = page.locator('#email');
    await enter_email.fill(user.email);

    const enter_password = page.locator('#password');
    await enter_password.fill(user.password);

    const click_login = page.locator('#loginButton');
    await click_login.click();

    await page.getByLabel('Show/hide account menu').click();
    await expect(page.locator('#navbarLogoutButton')).toBeVisible();

    await page.locator('#navbarLogoutButton').click();

    await page.getByLabel('Show/hide account menu').click();
    await expect(page.getByRole('menuitem', { name: 'Login' })).toBeVisible();
})