import { test as base, Page } from "@playwright/test";
import { LoginPage } from "@pages/LoginPage";
import { DashboardPage } from "@pages/DashboardPage";
import { AddEmployeePage } from "@pages/AddEmployeePage";
import { EmployeeListPage } from "@pages/EmployeeListPage";
import { ENV } from "@config/env.config";

type AuthFixtures = {
  authenticatedPage: Page;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  addEmployeePage: AddEmployeePage;
  employeeListPage: EmployeeListPage;
};

export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ page }, use) => {
    await page.goto("/web/index.php/auth/login");
    const loginPage = new LoginPage(page);
    await loginPage.login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);

    try {
      await page.waitForURL("**/dashboard**", { timeout: 20_000 });
    } catch {
      await page.goto("/web/index.php/auth/login");
      await loginPage.login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);
      await page.waitForURL("**/dashboard**", { timeout: 20_000 });
    }

    await use(page);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  dashboardPage: async ({ authenticatedPage }, use) => {
    await use(new DashboardPage(authenticatedPage));
  },

  addEmployeePage: async ({ authenticatedPage }, use) => {
    await use(new AddEmployeePage(authenticatedPage));
  },

  employeeListPage: async ({ authenticatedPage }, use) => {
    await use(new EmployeeListPage(authenticatedPage));
  },
});

export { expect } from "@playwright/test";
