import path from "path";
import { expect, Browser, Page } from "@playwright/test";
import { test } from "@fixtures/base.fixture";
import { DashboardPage } from "@pages/DashboardPage";
import { AddEmployeePage } from "@pages/AddEmployeePage";
import { EmployeeListPage } from "@pages/EmployeeListPage";
import { LoginPage } from "@pages/LoginPage";
import { readCSV } from "@helpers/csv.helper";
import { ENV } from "@config/env.config";
const ADD_EMP_URL = "/web/index.php/pim/addEmployee";

function resolveUploadPath(fileName: string): string {
  return path.join(process.cwd(), ENV.UPLOAD_DIR, fileName);
}
const CSV_PATH = "test-data/csv/Add_Employee.csv";
type TestRow = [
  tcId: string,
  firstName: string,
  middleName: string,
  lastName: string,
  empId: string,
  filePath: string,
  username: string,
  password: string,
  confirmPassword: string,
  status: string,
  expectedResult: string,
  expectedMessage: string,
];

let testData: TestRow[] = [];
try {
  testData = readCSV(CSV_PATH) as TestRow[];
} catch (e) {
  console.error(`Failed to load CSV: ${CSV_PATH}`, e);
}
async function isCustomRadioActive(
  page: Page,
  labelText: string,
): Promise<boolean> {
  try {
    const radioSpan = page.locator(
      `//label[contains(., '${labelText}')]//span[contains(@class, 'oxd-radio-input')]`,
    );
    const classes = await radioSpan.getAttribute("class");
    if (classes?.includes("active")) return true;
    const radioInput = page.locator(
      `//label[contains(., '${labelText}')]//input[@type='radio']`,
    );
    return await radioInput.isChecked();
  } catch {
    return false;
  }
}

async function navigateToAddEmployee(page: Page): Promise<void> {
  await new DashboardPage(page).clickMenuPIM();
  await page.goto(ADD_EMP_URL);
}
async function deleteEmployee(page: Page, firstName: string): Promise<void> {
  const listPage = new EmployeeListPage(page);
  await listPage.navigateTo();
  // FIX-2: smart search với autocomplete handling
  await listPage.enterSearchEmployeeNameWithWait(firstName);
  await listPage.clickSearchWithWait();
  if (!(await listPage.isNoRecordsFound())) {
    await listPage.deleteFirstRecord();
    await listPage.confirmDeleteAction();
    await listPage.waitForSuccessToast();
  }
}

async function createAdminSession(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ baseURL: ENV.BASE_URL });
  const page = await context.newPage();
  await page.goto("/web/index.php/auth/login");
  await new LoginPage(page).login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);
  await page.waitForURL("**/dashboard**", { timeout: 15_000 });
  return page;
}
test.describe("Add Employee", () => {
  test.afterAll(async ({ browser }) => {
    console.log("=== POST-CONDITION: Bulk delete all test employees ===");
    const page = await createAdminSession(browser);
    try {
      const listPage = new EmployeeListPage(page);
      await listPage.navigateTo();
      if (await listPage.isNoRecordsFound()) {
        console.log("Không có employee nào để xóa.");
        return;
      }

      await listPage.clickSelectAllCheckbox();
      await listPage.clickDeleteSelected();
      await listPage.confirmDeleteWithWait();

      const toast = await listPage.waitForSuccessToast();
      if (
        toast.toLowerCase().includes("success") ||
        toast.toLowerCase().includes("deleted")
      ) {
        console.log("Bulk delete succeeded.");
      } else {
        console.warn("Bulk delete: no success toast received.");
      }
    } catch (e) {
      console.warn("Bulk delete failed:", e);
    } finally {
      await page.context().close();
    }
  });
  // AE001–AE032
  for (const row of testData) {
    const [
      tcId,
      firstName,
      middleName,
      lastName,
      empId,
      filePath,
      username,
      password,
      confirmPassword,
      status,
      expectedResult,
      expectedMessage,
    ] = row;

    test(`${tcId}: Add Employee — ${expectedResult}`, async ({
      authenticatedPage,
    }) => {
      const page = authenticatedPage;
      let isEmployeeCreated = false;
      const cleanupFirstName = firstName || "Nhi";

      //  AVATAR ONLY
      if (expectedResult.startsWith("Avatar_")) {
        await navigateToAddEmployee(page);
        const addPage = new AddEmployeePage(page);

        await addPage.uploadAvatar(resolveUploadPath(filePath));
        await addPage.waitForAvatarFeedback();

        if (expectedResult === "Avatar_Error") {
          const actual = await addPage.getAvatarError();
          expect(actual, `${tcId}: Avatar error message mismatch`).toBe(
            expectedMessage,
          );
        } else if (expectedResult === "Avatar_Reset") {
          const fileChooserPromise = page.waitForEvent("filechooser");

          await page
            .locator(".employee-image-action, .employee-image-wrapper")
            .first()
            .click({ force: true });

          const fileChooser = await fileChooserPromise;
          await fileChooser.setFiles([]);
          const fileInput = page.locator("input[type='file']");
          await expect(fileInput).toHaveValue("");

          const plusIcon = page
            .locator(".oxd-icon.bi-plus, .oxd-file-input-icon")
            .first();
          await expect(plusIcon).toBeVisible({ timeout: 5000 });
        } else {
          const actual = await addPage.getAvatarError();
          expect(
            actual,
            `${tcId}: Successful upload should have no error`,
          ).toBe("");
        }
        return;
      }

      // PASSWORD STRENGTH
      if (expectedResult === "Password_Strength") {
        await navigateToAddEmployee(page);
        const addPage = new AddEmployeePage(page);
        await addPage.turnOnLoginDetails();
        await addPage.enterPassword(password);
        const strengthLocator = page.locator(
          `//span[contains(@class, 'oxd-chip') and normalize-space(text())='${expectedMessage}']`,
        );
        await expect(strengthLocator).toBeVisible({ timeout: 5_000 });
        const actualStrength = (await strengthLocator.innerText()).trim();
        expect(actualStrength, `${tcId}: Password strength mismatch`).toBe(
          expectedMessage,
        );
        return;
      }

      //  STATUS SWITCH
      if (expectedResult === "Status_Switch") {
        await navigateToAddEmployee(page);
        const addPage = new AddEmployeePage(page);
        await addPage.turnOnLoginDetails();

        await addPage.selectStatusDisabled();
        expect(
          await isCustomRadioActive(page, "Disabled"),
          `${tcId}: Disabled radio not active`,
        ).toBe(true);

        await addPage.selectStatusEnabled();
        expect(
          await isCustomRadioActive(page, "Enabled"),
          `${tcId}: Enabled radio not active`,
        ).toBe(true);
        return;
      }

      //  STANDARD FLOW
      await navigateToAddEmployee(page);
      const addPage = new AddEmployeePage(page);

      if (firstName) await addPage.enterFirstName(firstName);
      if (middleName) await addPage.enterMiddleName(middleName);
      if (lastName) await addPage.enterLastName(lastName);

      if (empId === "[BLANK]") {
        await addPage.enterEmployeeId("");
      } else if (empId) {
        await addPage.enterEmployeeId(empId);
      }

      if (filePath) {
        await addPage.uploadAvatar(resolveUploadPath(filePath));
        await addPage.waitForAvatarFeedback();
      }

      const needLoginDetails = !!(username || password || confirmPassword);
      if (needLoginDetails) {
        await addPage.turnOnLoginDetails();
        if (username) await addPage.enterUsername(username);
        if (password) await addPage.enterPassword(password);
        if (confirmPassword)
          await addPage.enterConfirmPassword(confirmPassword);
        if (status.toLowerCase() === "disabled") {
          await addPage.selectStatusDisabled();
        }
      }

      //  CANCEL
      if (expectedResult === "Cancel") {
        await addPage.clickCancel();
        await page.waitForURL("**/viewEmployeeList**", { timeout: 10_000 });
        expect(page.url()).toContain("viewEmployeeList");
        expect(page.url()).not.toContain("viewPersonalDetails");
        return;
      }

      //  SAVE & ASSERT
      await addPage.clickSave();

      try {
        await page.waitForURL("**/viewPersonalDetails**", { timeout: 15_000 });
        isEmployeeCreated = true;
      } catch {
        isEmployeeCreated = false;
      }

      switch (expectedResult) {
        case "Success":
          expect(isEmployeeCreated, `${tcId}: Employee not saved`).toBe(true);
          break;

        case "Error_FirstName": {
          const actual = await addPage.getFirstNameError();
          expect(actual, `${tcId}: FirstName error mismatch`).toBe(
            expectedMessage,
          );
          break;
        }
        case "Error_MiddleName": {
          const actual = await addPage.getMiddleNameError();
          expect(actual, `${tcId}: MiddleName error mismatch`).toBe(
            expectedMessage,
          );
          break;
        }
        case "Error_LastName": {
          const actual = await addPage.getLastNameError();
          expect(actual, `${tcId}: LastName error mismatch`).toBe(
            expectedMessage,
          );
          break;
        }
        case "Error_EmpId": {
          const actual = await addPage.getEmployeeIdError();
          expect(actual, `${tcId}: EmployeeId error mismatch`).toBe(
            expectedMessage,
          );
          break;
        }
        case "Error_Username": {
          const actual = await addPage.getUsernameError();
          expect(actual, `${tcId}: Username error mismatch`).toBe(
            expectedMessage,
          );
          break;
        }
        case "Error_Password": {
          const actual = await addPage.getPasswordError();
          expect(actual, `${tcId}: Password error mismatch`).toBe(
            expectedMessage,
          );
          break;
        }
        case "Error_ConfirmPassword": {
          const actual = await addPage.getConfirmPasswordError();
          expect(actual, `${tcId}: ConfirmPassword error mismatch`).toBe(
            expectedMessage,
          );
          break;
        }

        case "E2E_LoginSuccess": {
          expect(isEmployeeCreated, `${tcId}: Employee not saved`).toBe(true);
          const dashboard = new DashboardPage(page);
          const loginPage = new LoginPage(page);

          await dashboard.logout();
          await page.waitForURL("**/login**", { timeout: 10_000 });
          await loginPage.login(username, password);
          await page.waitForURL("**/dashboard**", { timeout: 10_000 });

          await dashboard.logout();
          await page.waitForURL("**/login**", { timeout: 10_000 });
          await loginPage.login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);
          await page.waitForURL("**/dashboard**", { timeout: 10_000 });
          break;
        }

        case "E2E_LoginDisabled": {
          expect(
            isEmployeeCreated,
            `${tcId}: Disabled employee not saved`,
          ).toBe(true);
          const dashboard = new DashboardPage(page);
          const loginPage = new LoginPage(page);

          await dashboard.logout();
          await page.waitForURL("**/login**", { timeout: 10_000 });
          await loginPage.login(username, password);

          await page.waitForTimeout(2000);
          expect(page.url()).toContain("login");
          const errorMsg = await loginPage.getErrorMessage();
          expect(errorMsg).toContain(expectedMessage);

          await loginPage.login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);
          await page.waitForURL("**/dashboard**", { timeout: 10_000 });
          break;
        }

        default:
          throw new Error(
            `${tcId}: Unknown expectedResult: [${expectedResult}]`,
          );
      }

      // CLEANUP
      if (isEmployeeCreated && cleanupFirstName) {
        await deleteEmployee(page, cleanupFirstName);
      }
    });
  }
});
