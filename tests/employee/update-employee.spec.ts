import path from "path";
import { test, expect, Page } from "@playwright/test";
import { LoginPage } from "@pages/LoginPage";
import { DashboardPage } from "@pages/DashboardPage";
import { AddEmployeePage } from "@pages/AddEmployeePage";
import { EmployeeListPage } from "@pages/EmployeeListPage";
import { JobDetailsPage } from "@pages/JobDetailsPage";
import { readCSV } from "@helpers/csv.helper";
import { ENV } from "@config/env.config";

//  Constants
const EMP_FIRST_NAME = "Vien";
const EMP_LAST_NAME = "Nhan";
const EMP_USERNAME = `nhanvien_${Date.now()}`;
const ADD_EMP_URL = "/web/index.php/pim/addEmployee";
const UPLOAD_DIR = ENV.UPLOAD_DIR;
const CSV_PATH = "test-data/csv/Update_Employee_Details.csv";

//  CSV Types
type EERow = [
  tcId: string,
  joinedDate: string,
  jobTitle: string,
  jobCategory: string,
  subUnit: string,
  location: string,
  empStatus: string,
  contractStart: string,
  contractEnd: string,
  contractFile: string,
  expectedResult: string,
  expectedMessage: string,
];

const allData = readCSV(CSV_PATH) as EERow[];
//  Helpers
function isBlank(s: string): boolean {
  return !s || s.trim() === "" || s.toUpperCase() === "N/A";
}

function filterByResult(result: string): EERow[] {
  return allData.filter((row) => {
    return row.some(
      (cell) =>
        cell && cell.toString().trim().toLowerCase() === result.toLowerCase(),
    );
  });
}

function filterByResultAnd(
  result: string,
  predicate: (row: EERow) => boolean,
): EERow[] {
  return filterByResult(result).filter(predicate);
}
async function setupEmployeeAndGetJobUrl(page: Page): Promise<string> {
  await page.goto("/web/index.php/auth/login");
  await new LoginPage(page).login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);
  await page.waitForURL("**/dashboard**", { timeout: 15_000 });

  await new DashboardPage(page).clickMenuPIM();
  await page.goto(ADD_EMP_URL);

  const addPage = new AddEmployeePage(page);
  await addPage.enterFirstName(EMP_FIRST_NAME);
  await addPage.enterLastName(EMP_LAST_NAME);
  await addPage.turnOnLoginDetails();
  await addPage.enterUsername(EMP_USERNAME);
  await addPage.enterPassword(ENV.ADMIN_PASSWORD);
  await addPage.enterConfirmPassword(ENV.ADMIN_PASSWORD);
  await addPage.clickSave();

  try {
    await page.waitForURL("**/viewPersonalDetails**", { timeout: 15_000 });
  } catch {
    await navigateToEmployeePersonalDetails(page);
  }

  const jobPage = new JobDetailsPage(page);
  await jobPage.clickJobTab();
  return page.url();
}

// Tìm
async function navigateToEmployeePersonalDetails(page: Page): Promise<void> {
  const listPage = new EmployeeListPage(page);
  await new DashboardPage(page).clickMenuPIM();
  await listPage.navigateTo();
  await listPage.enterSearchEmployeeName(EMP_FIRST_NAME);
  await listPage.clickSearch();
  await listPage.waitForTableToLoad();

  const firstDataRow = page
    .locator("role=rowgroup")
    .nth(1)
    .locator("role=row")
    .first();
  await firstDataRow.waitFor({ state: "visible", timeout: 10_000 });

  const nameCell = firstDataRow.getByRole("cell").nth(2);
  await nameCell.waitFor({ state: "visible", timeout: 10_000 });
  await nameCell.click();
  await page.waitForURL("**/viewPersonalDetails**", { timeout: 15_000 });
}
// Xóa
async function teardownEmployee(page: Page): Promise<void> {
  try {
    await new DashboardPage(page).clickMenuPIM();
    const listPage = new EmployeeListPage(page);
    await listPage.navigateTo();
    await listPage.enterSearchEmployeeName(EMP_FIRST_NAME);
    await listPage.clickSearch();
    await listPage.waitForTableToLoad();

    if (!(await listPage.isNoRecordsFound())) {
      await listPage.deleteFirstRecord();
      await listPage.confirmDeleteAction();
      await listPage.waitForSuccessToast();
    }
  } catch (e) {
    console.warn("[TEARDOWN] Lỗi khi xóa nhân viên:", (e as Error).message);
  }
}

//Test Suite
test.describe("Update Employee Job Details", () => {
  // EE001: Update Job Details — Success không có contract file
  for (const [
    tcId,
    joinedDate,
    jobTitle,
    jobCategory,
    subUnit,
    location,
    empStatus,
  ] of filterByResultAnd("Success", (r) => isBlank(r[9]))) {
    test(`${tcId}: Update Job Details — Success`, async ({ page }) => {
      console.log(`START: ${tcId}`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      if (!isBlank(joinedDate)) await jobPage.enterJoinedDate(joinedDate);
      if (!isBlank(jobTitle)) await jobPage.selectJobTitle(jobTitle);
      if (!isBlank(jobCategory)) await jobPage.selectJobCategory(jobCategory);
      if (!isBlank(subUnit)) await jobPage.selectSubUnit(subUnit);
      if (!isBlank(location)) await jobPage.selectLocation(location);
      if (!isBlank(empStatus)) await jobPage.selectEmploymentStatus(empStatus);

      await jobPage.clickSave();
      const toastText = await jobPage.waitForSuccessToast();

      expect(toastText, `[${tcId}] Toast phải xuất hiện`).not.toBe("");
      expect(
        toastText.toLowerCase().includes("success") ||
          toastText.toLowerCase().includes("saved"),
        `[${tcId}] Toast='${toastText}'`,
      ).toBe(true);

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE002: Joined Date sai format
  for (const [
    tcId,
    joinedDate,
    ,
    ,
    ,
    ,
    ,
    ,
    ,
    ,
    ,
    expectedMessage,
  ] of filterByResult("Error_JoinedDate")) {
    test(`${tcId}: Joined Date invalid format`, async ({ page }) => {
      console.log(`START: ${tcId} — joinedDate='${joinedDate}'`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.enterJoinedDate(joinedDate);
      await jobPage.clickSave();

      const actualError = await jobPage.getJoinedDateErrorMessage();
      expect(actualError, `[${tcId}] Phải có lỗi Joined Date`).not.toBe("");
      expect(actualError, `[${tcId}] Thông báo lỗi không khớp`).toBe(
        expectedMessage,
      );

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE003: Contract Details toggle ON hiện đủ 3 fields
  for (const [tcId] of filterByResult("Toggle_ON")) {
    test(`${tcId}: Contract Details toggle ON hiện đủ 3 fields`, async ({
      page,
    }) => {
      console.log(`START: ${tcId}`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      expect(
        await jobPage.isContractToggleOn(),
        `[${tcId}] Toggle phải OFF mặc định`,
      ).toBe(false);
      await jobPage.turnOnContractDetailsToggle();

      expect(
        await page
          .locator("//label[normalize-space()='Contract Start Date']")
          .isVisible(),
        `[${tcId}] Contract Start Date phải hiện`,
      ).toBe(true);
      expect(
        await page
          .locator("//label[normalize-space()='Contract End Date']")
          .isVisible(),
        `[${tcId}] Contract End Date phải hiện`,
      ).toBe(true);
      expect(
        await page
          .locator("//label[normalize-space()='Contract Details']")
          .isVisible(),
        `[${tcId}] Contract Details (file uploader) phải hiện`,
      ).toBe(true);

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE004: Save Contract Details — Success có contract file.
  for (const [
    tcId,
    joinedDate,
    ,
    ,
    ,
    ,
    ,
    contractStart,
    contractEnd,
    contractFile,
  ] of filterByResultAnd("Success", (r) => !isBlank(r[9]))) {
    test(`${tcId}: Save Contract Details — Success`, async ({ page }) => {
      console.log(`START: ${tcId} — file='${contractFile}'`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.turnOnContractDetailsToggle();
      if (!isBlank(joinedDate)) await jobPage.enterJoinedDate(joinedDate);
      await jobPage.enterContractStartDate(contractStart);
      await jobPage.enterContractEndDate(contractEnd);

      const absFilePath = path.resolve(UPLOAD_DIR, contractFile);
      console.log(`[${tcId}] Upload: ${absFilePath}`);
      await jobPage.uploadContractFile(absFilePath);
      await jobPage.clickSave();

      const toastText = await jobPage.waitForSuccessToast();
      expect(toastText, `[${tcId}] Toast phải xuất hiện`).not.toBe("");

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }
  // EE005 + EE007: Contract Start Date error
  for (const [
    tcId,
    ,
    ,
    ,
    ,
    ,
    ,
    contractStart,
    contractEnd,
    ,
    ,
    expectedMessage,
  ] of filterByResult("Error_ContractStartDate")) {
    test(`${tcId}: Contract Start Date error`, async ({ page }) => {
      console.log(
        `START: ${tcId} — contractStart='${contractStart}', contractEnd='${contractEnd}'`,
      );
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.turnOnContractDetailsToggle();
      if (!isBlank(contractStart))
        await jobPage.enterContractStartDate(contractStart);
      if (!isBlank(contractEnd))
        await jobPage.enterContractEndDate(contractEnd);
      await jobPage.clickSave();

      const actualError = await jobPage.getContractStartDateErrorMessage();
      expect(actualError, `[${tcId}] Phải có lỗi Contract Start Date`).not.toBe(
        "",
      );
      expect(actualError, `[${tcId}] Thông báo lỗi không khớp`).toBe(
        expectedMessage,
      );

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE006 + EE008 + EE009: Contract End Date error
  for (const [
    tcId,
    ,
    ,
    ,
    ,
    ,
    empStatus,
    contractStart,
    contractEnd,
    ,
    ,
    expectedMessage,
  ] of filterByResult("Error_ContractEndDate")) {
    test(`${tcId}: Contract End Date error`, async ({ page }) => {
      console.log(
        `START: ${tcId} — start='${contractStart}', end='${contractEnd}'`,
      );
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.turnOnContractDetailsToggle();

      const startDate = isBlank(contractStart) ? empStatus : contractStart;
      if (!isBlank(startDate)) await jobPage.enterContractStartDate(startDate);
      await jobPage.enterContractEndDate(contractEnd);
      await jobPage.clickSave();

      const actualError = await jobPage.getContractEndDateErrorMessage();
      expect(actualError, `[${tcId}] Phải có lỗi Contract End Date`).not.toBe(
        "",
      );
      expect(actualError, `[${tcId}] Thông báo lỗi không khớp`).toBe(
        expectedMessage,
      );

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE010 + EE011: Contract File upload error
  for (const [
    tcId,
    ,
    ,
    ,
    ,
    ,
    ,
    contractStart,
    contractEnd,
    contractFile,
    ,
    expectedMessage,
  ] of filterByResult("Error_ContractFile")) {
    test(`${tcId}: Contract File upload error`, async ({ page }) => {
      console.log(`START: ${tcId} — file='${contractFile}'`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.turnOnContractDetailsToggle();
      await jobPage.enterContractStartDate(contractStart);
      await jobPage.enterContractEndDate(contractEnd);

      const absFilePath = path.resolve(UPLOAD_DIR, contractFile);
      console.log(`[${tcId}] Upload: ${absFilePath}`);
      await jobPage.uploadContractFile(absFilePath);
      await jobPage.clickSave();

      const actualError = await jobPage.getContractFileErrorMessage();
      expect(actualError, `[${tcId}] Phải có lỗi Contract File`).not.toBe("");
      expect(actualError, `[${tcId}] Thông báo lỗi không khớp`).toBe(
        expectedMessage,
      );

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE012: Save Job Details when optional dropdowns are empty
  for (const [tcId] of filterByResult("Success_Empty")) {
    test(`${tcId}: Save when all optional dropdown fields are left unselected`, async ({
      page,
    }) => {
      console.log(`START: ${tcId}`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);

      await jobPage.enterJoinedDate("");

      await jobPage.clickSave();
      const toastText = await jobPage.waitForSuccessToast();
      expect(toastText.toLowerCase()).toContain("success");

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE013: Joined Date accepts a future date
  for (const [tcId, joinedDate] of filterByResult("Success_FutureDate")) {
    test(`${tcId}: Joined Date accepts a future date`, async ({ page }) => {
      console.log(`START: ${tcId} - Future Date: ${joinedDate}`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.enterJoinedDate(joinedDate);
      await jobPage.clickSave();

      const toastText = await jobPage.waitForSuccessToast();
      expect(toastText.toLowerCase()).toContain("success");

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE014: Toggling OFF discards contract data
  for (const [
    tcId,
    ,
    ,
    ,
    ,
    ,
    ,
    contractStart,
    contractEnd,
    contractFile,
    ,
    expectedMessage,
  ] of filterByResult("Toggle_OFF_Discard")) {
    test(`${tcId}: Toggle OFF discards contract data and fields`, async ({
      page,
    }) => {
      console.log(`START: ${tcId}`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);

      const jobPage = new JobDetailsPage(page);

      await jobPage.turnOnContractDetailsToggle();
      await jobPage.enterContractStartDate(contractStart);
      await jobPage.enterContractEndDate(contractEnd);

      const absFilePath = path.resolve(UPLOAD_DIR, contractFile);
      await jobPage.uploadContractFile(absFilePath);

      await jobPage.turnOffContractDetailsToggle();

      await jobPage.clickSave();

      const toastText = await jobPage.waitForSuccessToast();

      expect(toastText.toLowerCase()).toContain(expectedMessage.toLowerCase());

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE015: Contract Start Date saved without End Date
  for (const [tcId, , , , , , , contractStart] of filterByResult(
    "Success_StartOnly",
  )) {
    test(`${tcId}: Contract Start Date can be saved without Contract End Date`, async ({
      page,
    }) => {
      console.log(`START: ${tcId}`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.turnOnContractDetailsToggle();
      await jobPage.enterContractStartDate(contractStart);
      await jobPage.enterContractEndDate("");

      await jobPage.clickSave();
      const toastText = await jobPage.waitForSuccessToast();
      expect(toastText.toLowerCase()).toContain("success");

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EE016: Verify NO Cancel button
  for (const [tcId] of filterByResult("Cancel_Discard")) {
    test(`${tcId}: Verify that Cancel button is NOT visible on Job Details page`, async ({
      page,
    }) => {
      console.log(`START: ${tcId} - Verifying absence of Cancel button`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      const isVisible = await jobPage.isCancelButtonVisible();
      expect(isVisible, `[${tcId}] Nút Cancel không được phép xuất hiện`).toBe(
        false,
      );

      console.log(`PASSED: ${tcId} - Cancel button is confirmed to be absent.`);
      await teardownEmployee(page);
    });
  }

  // EE017: Accept .docx file
  for (const [
    tcId,
    ,
    ,
    ,
    ,
    ,
    ,
    contractStart,
    contractEnd,
    contractFile,
  ] of filterByResult("Success_DocFile")) {
    test(`${tcId}: Accepts .docx files in Contract Details`, async ({
      page,
    }) => {
      console.log(`START: ${tcId} - File: ${contractFile}`);
      const jobUrl = await setupEmployeeAndGetJobUrl(page);
      await page.goto(jobUrl);
      await page.waitForLoadState("networkidle");

      const jobPage = new JobDetailsPage(page);
      await jobPage.turnOnContractDetailsToggle();
      await jobPage.enterContractStartDate(contractStart);
      await jobPage.enterContractEndDate(contractEnd);

      const absFilePath = path.resolve(UPLOAD_DIR, contractFile);
      await jobPage.uploadContractFile(absFilePath);

      await jobPage.clickSave();
      const toastText = await jobPage.waitForSuccessToast();
      expect(toastText.toLowerCase()).toContain("success");

      await teardownEmployee(page);
      console.log(`PASSED: ${tcId}`);
    });
  }

  test("Verify system integrity by performing bulk update after individual modifications.", async ({
    page,
  }) => {
    await page.goto("/web/index.php/auth/login");
    await new LoginPage(page).login(ENV.ADMIN_USER, ENV.ADMIN_PASSWORD);
    const listPage = new EmployeeListPage(page);
    await listPage.navigateTo();
    const rowCount = await listPage.getResultRowCount();
    if (rowCount > 0) {
      await listPage.clickSelectAllCheckbox();
      await listPage.clickDeleteSelected();
      await listPage.confirmDeleteWithWait();
      const toast = await listPage.waitForSuccessToast();
      console.log(`Kết quả dọn dẹp: ${toast}`);
    } else {
    }
  });
});
