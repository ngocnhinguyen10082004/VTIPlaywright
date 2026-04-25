import { test, expect, Browser, Page } from "@playwright/test";
import { LoginPage } from "@pages/LoginPage";
import { DashboardPage } from "@pages/DashboardPage";
import { AddEmployeePage } from "@pages/AddEmployeePage";
import { EmployeeListPage } from "@pages/EmployeeListPage";
import { readCSV } from "@helpers/csv.helper";
import { ENV } from "@config/env.config";

const ADD_EMP_URL = "/web/index.php/pim/addEmployee";
const CSV_PATH = "test-data/csv/System_Authentication.csv";

type LoginRow = [
  tcId: string,
  username: string,
  password: string,
  expectedMessage: string,
];

const loginData = readCSV(CSV_PATH) as LoginRow[];

async function createAdminSession(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ baseURL: ENV.BASE_URL });
  const page = await context.newPage();
  await page.goto("/web/index.php/auth/login");
  await new LoginPage(page).login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);
  await page.waitForURL("**/dashboard**", { timeout: 15_000 });
  return page;
}

test.describe("System Authentication", () => {
  test.beforeAll(async ({ browser }) => {
    console.log("=== PRE-CONDITION: Creating test user ===");
    const page = await createAdminSession(browser);

    try {
      const dashboardPage = new DashboardPage(page);
      const addPage = new AddEmployeePage(page);

      await dashboardPage.clickMenuPIM();
      await page.goto(ADD_EMP_URL);

      await addPage.enterFirstName("Nhi");
      await addPage.enterMiddleName("Ngoc");
      await addPage.enterLastName("Nguyen");
      await addPage.turnOnLoginDetails();
      await addPage.enterUsername(ENV.TEST_USER);
      await addPage.enterPassword(ENV.TEST_PASSWORD);
      await addPage.enterConfirmPassword(ENV.TEST_PASSWORD);
      await addPage.clickSave();

      await page.waitForURL("**/viewPersonalDetails**", { timeout: 15_000 });

      await dashboardPage.logout();
      await page.waitForURL("**/login**", { timeout: 10_000 });

      console.log("=== PRE-CONDITION: Test user created ===");
    } finally {
      await page.context().close();
    }
  });

  for (const [tcId, username, password, expectedMessage] of loginData) {
    test(`${tcId}: Login Failure — ${expectedMessage}`, async ({ page }) => {
      await page.goto("/web/index.php/auth/login");
      const loginPage = new LoginPage(page);

      await loginPage.enterUsername(username);
      await loginPage.enterPassword(password);
      await loginPage.clickLogin();

      if (expectedMessage === "Required") {
        if (!username) {
          await expect(
            page.locator(
              "//input[@name='username']/../following-sibling::span",
            ),
          ).toHaveText("Required");
        }
        if (!password) {
          await expect(
            page.locator(
              "//input[@name='password']/../following-sibling::span",
            ),
          ).toHaveText("Required");
        }
      } else {
        await expect(page.locator(".oxd-alert-content-text")).toHaveText(
          expectedMessage,
          { timeout: 10_000 },
        );
      }
    });
  }

  test("SA005: Login success and logout", async ({ page }) => {
    await page.goto("/web/index.php/auth/login");

    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);

    await loginPage.login(ENV.TEST_USER, ENV.TEST_PASSWORD);

    await page.waitForURL("**/dashboard**", { timeout: 15_000 });
    expect(page.url()).toContain("dashboard");

    await dashboardPage.logout();

    await page.waitForURL("**/auth/login**", { timeout: 10_000 });
    expect(page.url()).toContain("auth/login");
  });

  test("LG008: Verify that the system blocks login after multiple consecutive failed login attempts", async ({
    page,
  }) => {
    await page.goto("/web/index.php/auth/login");
    const loginPage = new LoginPage(page);
    const wrongPassword = "wrong_pass";
    const maxAttempts = 5;
    for (let i = 1; i <= maxAttempts; i++) {
      await loginPage.enterUsername(ENV.TEST_USER);
      await loginPage.enterPassword(wrongPassword);
      await loginPage.clickLogin();
      if (i < maxAttempts) {
        await expect(page.locator(".oxd-alert-content-text")).toHaveText(
          "Invalid credentials",
          { timeout: 10_000 },
        );
      } else {
        await expect(page.locator(".oxd-alert-content-text")).toContainText(
          "Account locked",
          { ignoreCase: true, timeout: 10_000 },
        );
      }
    }
  });

  test("LG009: Verify that pressing the browser Back button after logout does not restore the authenticated session", async ({
    page,
  }) => {
    await page.goto("/web/index.php/auth/login");
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);
    await loginPage.login(ENV.TEST_USER, ENV.TEST_PASSWORD);
    await page.waitForURL("**/dashboard**", { timeout: 15_000 });
    await dashboardPage.logout();
    await page.waitForURL("**/auth/login**", { timeout: 10_000 });
    await page.goBack();
    await page.waitForURL("**/auth/login**", { timeout: 5_000 });
    expect(page.url()).toContain("auth/login");
  });

  test.afterAll(async ({ browser }) => {
    console.log("=== POST-CONDITION: Deleting test user ===");
    const page = await createAdminSession(browser);

    try {
      const dashboardPage = new DashboardPage(page);
      const listPage = new EmployeeListPage(page);

      await dashboardPage.clickMenuPIM();
      await listPage.navigateTo();

      await listPage.enterSearchEmployeeNameWithWait("Nhi");
      await listPage.clickSearchWithWait();

      if (!(await listPage.isNoRecordsFound())) {
        await listPage.deleteFirstRecord();
        await listPage.confirmDeleteAction();
        await listPage.waitForSuccessToast();
      }

      console.log("=== POST-CONDITION: Done ===");
    } finally {
      await page.context().close();
    }
  });
});
