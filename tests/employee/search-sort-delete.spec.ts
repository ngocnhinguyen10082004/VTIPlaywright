import { test, expect } from "@playwright/test";
import { LoginPage } from "@pages/LoginPage";
import { DashboardPage } from "@pages/DashboardPage";
import { AddEmployeePage } from "@pages/AddEmployeePage";
import { EmployeeListPage, SortColumn } from "@pages/EmployeeListPage";
import { JobDetailsPage } from "@pages/JobDetailsPage";
import { readCSV } from "@helpers/csv.helper";
const ADMIN_USER = process.env.ADMIN_USER ?? "orange";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "Nhi12345678900@";
const ADD_EMP_URL = "/web/index.php/pim/addEmployee";

const COL_ID = 2;
const COL_FIRST_NAME = 3;
const COL_LAST_NAME = 4;
const COL_JOB_TITLE = 5;
const COL_EMP_STATUS = 6;
const COL_SUB_UNIT = 7;

const CSV_PATH = "test-data/csv/Search_Sort_and_Delete_Employee.csv";
type ELRow = [
  tcId: string,
  testType: string,
  searchName: string,
  empStatus: string,
  jobTitle: string,
  subUnit: string,
  sortCol: string,
  sortDir: string,
  deleteName: string,
  expectedResult: string,
  expectedMessage: string,
];
const allData = readCSV(CSV_PATH) as ELRow[];

function filterCSV(types: string[]): ELRow[] {
  return allData.filter((row) =>
    types.some((t) => row[1].trim().toUpperCase() === t.toUpperCase()),
  );
}

function isBlank(s: string): boolean {
  return !s || s.trim() === "" || s.toUpperCase() === "N/A";
}
// ─── Sort helpers ─────────────────────────────────────────────────────────────
function parseSortColumn(colName: string): SortColumn {
  switch (colName.toUpperCase().trim()) {
    case "ID":
      return "ID";
    case "FIRST_NAME":
      return "FIRST_NAME";
    case "LAST_NAME":
      return "LAST_NAME";
    case "JOB_TITLE":
      return "JOB_TITLE";
    case "EMP_STATUS":
      return "EMP_STATUS";
    case "SUB_UNIT":
      return "SUB_UNIT";
    default:
      return "FIRST_NAME";
  }
}

function getDataColIndex(column: SortColumn): number {
  switch (column) {
    case "ID":
      return COL_ID;
    case "FIRST_NAME":
      return COL_FIRST_NAME;
    case "LAST_NAME":
      return COL_LAST_NAME;
    case "JOB_TITLE":
      return COL_JOB_TITLE;
    case "EMP_STATUS":
      return COL_EMP_STATUS;
    case "SUB_UNIT":
      return COL_SUB_UNIT;
    default:
      return COL_FIRST_NAME;
  }
}

function assertSortOrder(
  tcId: string,
  values: string[],
  sortDir: string,
  colName: string,
): void {
  if (values.length < 2) {
    console.warn(
      `[${tcId}] Không đủ dữ liệu để kiểm tra sort (${values.length} phần tử)`,
    );
    return;
  }
  const expected = [...values].sort((a, b) =>
    sortDir.toUpperCase() === "ASC"
      ? a.toLowerCase().localeCompare(b.toLowerCase())
      : b.toLowerCase().localeCompare(a.toLowerCase()),
  );
  expect(
    values,
    `[${tcId}] Cột '${colName}' chưa sort đúng '${sortDir}'.\n` +
      `  Actual  : ${values}\n  Expected: ${expected}`,
  ).toEqual(expected);
}

test.describe.serial("Employee List — Search, Sort, Delete", () => {
  let sharedPage: import("@playwright/test").Page;

  function getListPage() {
    return new EmployeeListPage(sharedPage);
  }
  function getDashboard() {
    return new DashboardPage(sharedPage);
  }
  function getAddPage() {
    return new AddEmployeePage(sharedPage);
  }
  function getJobPage() {
    return new JobDetailsPage(sharedPage);
  }
  // @BeforeClass masterPreCondition
  test.beforeAll(async ({ browser }) => {
    test.setTimeout(120_000);
    console.log("=== MASTER PRE-CONDITION: Start ===");

    const context = await browser.newContext({
      baseURL: process.env.BASE_URL ?? "http://localhost:8080",
    });
    sharedPage = await context.newPage();

    await sharedPage.goto("/web/index.php/auth/login");
    await new LoginPage(sharedPage).login(ADMIN_USER, ADMIN_PASSWORD);
    await sharedPage.waitForURL("**/dashboard**", { timeout: 15_000 });

    await createEmployee("Vien", "", "Nhan");
    await assignJobDetails(
      "Vien",
      "Automation Tester",
      "Quality Assurance Department",
      "Internship",
    );

    await createEmployee("Ngoc", "", "Nhi");
    await assignJobDetails(
      "Nhi",
      "Scrum Master",
      "Engineering Department",
      "Full-Time Permanent",
    );

    console.log("=== MASTER PRE-CONDITION: Done ===");
  });
  // Pre-condition helpers
  async function createEmployee(
    firstName: string,
    middleName: string,
    lastName: string,
  ): Promise<void> {
    await sharedPage.goto(ADD_EMP_URL);
    const addPage = getAddPage();
    await addPage.enterFirstName(firstName);
    if (middleName) await addPage.enterMiddleName(middleName);
    await addPage.enterLastName(lastName);
    await addPage.clickSave();

    try {
      await sharedPage.waitForURL("**/viewPersonalDetails**", {
        timeout: 15_000,
      });
      console.log(`[PRE] Tạo nhân viên '${firstName} ${lastName}' thành công`);
    } catch {
      console.warn(
        `[PRE] Không chuyển sang Personal Details cho '${firstName} ${lastName}'`,
      );
    }
  }
  async function assignJobDetails(
    searchKeyword: string,
    jobTitle: string,
    subUnit: string,
    employmentStatus: string,
  ): Promise<void> {
    const listPage = getListPage();
    const jobPage = getJobPage();

    await listPage.navigateTo();
    await listPage.enterEmployeeNameAndSelect(searchKeyword);
    await listPage.clickSearchWithWait();
    const firstDataRow = sharedPage
      .locator("role=rowgroup")
      .nth(1)
      .locator("role=row")
      .first();
    await firstDataRow.waitFor({ state: "visible", timeout: 10_000 });
    await firstDataRow.click();
    await sharedPage.waitForURL("**/viewPersonalDetails**", {
      timeout: 15_000,
    });

    await jobPage.clickJobTab();
    await jobPage.selectJobTitle(jobTitle);
    await jobPage.selectSubUnit(subUnit);
    await jobPage.selectEmploymentStatus(employmentStatus);
    await jobPage.clickSave();

    const toastLocator = sharedPage.locator(
      "//div[contains(@class,'oxd-toast--success')]",
    );
    try {
      await toastLocator.waitFor({ state: "visible", timeout: 10_000 });
      console.log(`[PRE] Gán Job Details cho '${searchKeyword}' thành công`);
    } catch {
      console.warn(
        `[PRE] Không thấy toast sau khi Save Job Details cho '${searchKeyword}'`,
      );
    }
  }

  async function deleteEmployeeIfExists(keyword: string): Promise<void> {
    const listPage = getListPage();
    await listPage.navigateTo();
    await listPage.enterSearchEmployeeNameWithWait(keyword);
    await listPage.clickSearchWithWait();
    if (await listPage.isNoRecordsFound()) return;
    await listPage.clickDeleteFirstRecordWithWait();
    await listPage.confirmDeleteWithWait();
    await listPage.waitForSuccessToast();
    console.log(`[POST] Đã xóa '${keyword}'`);
  }

  async function navigateToEmployeeList(): Promise<void> {
    await getListPage().navigateTo();
  }

  async function assertSearchResultByKeyword(
    tcId: string,
    expectedResult: string,
    keyword: string,
  ): Promise<void> {
    const listPage = getListPage();
    if (expectedResult.toUpperCase() === "PASS") {
      const count = await listPage.getResultRowCount();
      expect(
        count,
        `[${tcId}] Phải có kết quả với keyword='${keyword}'`,
      ).toBeGreaterThan(0);
      expect(
        await listPage.anyColumnContainsKeyword(
          keyword,
          COL_FIRST_NAME,
          COL_LAST_NAME,
        ),
        `[${tcId}] Mỗi hàng phải có First/Last Name chứa '${keyword}'`,
      ).toBe(true);
    } else {
      expect(
        await listPage.isNoRecordsFound(),
        `[${tcId}] Phải hiện 'No Records Found' với keyword='${keyword}'`,
      ).toBe(true);
    }
  }
  // SEARCH TESTS — EL001-EL012
  // EL001-EL003: Search by Name
  for (const [tcId, , searchName, , , , , , , expectedResult] of filterCSV([
    "SEARCH_BY_NAME",
  ])) {
    test(`${tcId}: Search by Name='${searchName}'`, async () => {
      console.log(`START: ${tcId} — Search by Name='${searchName}'`);
      await navigateToEmployeeList();
      const listPage = getListPage();
      await listPage.enterSearchEmployeeNameWithWait(searchName);
      await listPage.clickSearchWithWait();
      await assertSearchResultByKeyword(tcId, expectedResult, searchName);
      console.log(`PASSED: ${tcId}`);
    });
  }
  // EL004-EL005: Search by Employment Status
  for (const [tcId, , , empStatus, , , , , , expectedResult] of filterCSV([
    "SEARCH_BY_STATUS",
  ])) {
    test(`${tcId}: Search by Status='${empStatus}'`, async () => {
      console.log(`START: ${tcId} — Search by Status='${empStatus}'`);
      await navigateToEmployeeList();
      const listPage = getListPage();
      await listPage.selectEmploymentStatus(empStatus);
      await listPage.clickSearchWithWait();

      if (expectedResult.toUpperCase() === "PASS") {
        expect(
          await listPage.getResultRowCount(),
          `[${tcId}] Phải có kết quả với Status='${empStatus}'`,
        ).toBeGreaterThan(0);
        expect(
          await listPage.allRowsHaveExactValue(COL_EMP_STATUS, empStatus),
          `[${tcId}] Tất cả hàng phải có Status='${empStatus}'`,
        ).toBe(true);
      } else {
        expect(
          await listPage.isNoRecordsFound(),
          `[${tcId}] Phải hiện 'No Records Found'`,
        ).toBe(true);
      }
      console.log(`PASSED: ${tcId}`);
    });
  }
  // EL006-EL007: Search by Job Title
  for (const [tcId, , , , jobTitle, , , , , expectedResult] of filterCSV([
    "SEARCH_BY_JOB_TITLE",
  ])) {
    test(`${tcId}: Search by Job Title='${jobTitle}'`, async () => {
      console.log(`START: ${tcId} — Search by JobTitle='${jobTitle}'`);
      await navigateToEmployeeList();
      const listPage = getListPage();
      await listPage.selectJobTitle(jobTitle);
      await listPage.clickSearchWithWait();

      if (expectedResult.toUpperCase() === "PASS") {
        expect(
          await listPage.getResultRowCount(),
          `[${tcId}] Phải có kết quả với Job Title='${jobTitle}'`,
        ).toBeGreaterThan(0);
        expect(
          await listPage.allRowsHaveExactValue(COL_JOB_TITLE, jobTitle),
          `[${tcId}] Tất cả hàng phải có Job Title='${jobTitle}'`,
        ).toBe(true);
      } else {
        expect(
          await listPage.isNoRecordsFound(),
          `[${tcId}] Phải hiện 'No Records Found'`,
        ).toBe(true);
      }
      console.log(`PASSED: ${tcId}`);
    });
  }
  // EL008-EL009: Search by Sub Unit
  for (const [tcId, , , , , subUnit, , , , expectedResult] of filterCSV([
    "SEARCH_BY_SUB_UNIT",
  ])) {
    test(`${tcId}: Search by Sub Unit='${subUnit}'`, async () => {
      console.log(`START: ${tcId} — Search by SubUnit='${subUnit}'`);
      await navigateToEmployeeList();
      const listPage = getListPage();
      await listPage.selectSubUnit(subUnit);
      await listPage.clickSearchWithWait();

      if (expectedResult.toUpperCase() === "PASS") {
        expect(
          await listPage.getResultRowCount(),
          `[${tcId}] Phải có kết quả với Sub Unit='${subUnit}'`,
        ).toBeGreaterThan(0);
        expect(
          await listPage.allRowsHaveExactValue(COL_SUB_UNIT, subUnit),
          `[${tcId}] Tất cả hàng phải có Sub Unit='${subUnit}'`,
        ).toBe(true);
      } else {
        expect(
          await listPage.isNoRecordsFound(),
          `[${tcId}] Phải hiện 'No Records Found'`,
        ).toBe(true);
      }
      console.log(`PASSED: ${tcId}`);
    });
  }
  // EL010-EL011: Combined Search
  for (const [
    tcId,
    ,
    searchName,
    empStatus,
    jobTitle,
    subUnit,
    ,
    ,
    ,
    expectedResult,
  ] of filterCSV(["SEARCH_COMBINED"])) {
    test(`${tcId}: Combined Search`, async () => {
      console.log(`START: ${tcId} — Combined search`);
      await navigateToEmployeeList();
      const listPage = getListPage();

      if (!isBlank(searchName))
        await listPage.enterSearchEmployeeNameWithWait(searchName);
      if (!isBlank(empStatus)) await listPage.selectEmploymentStatus(empStatus);
      if (!isBlank(jobTitle)) await listPage.selectJobTitle(jobTitle);
      if (!isBlank(subUnit)) await listPage.selectSubUnit(subUnit);

      await listPage.clickSearchWithWait();

      if (expectedResult.toUpperCase() === "PASS") {
        expect(
          await listPage.getResultRowCount(),
          `[${tcId}] Phải có ≥1 kết quả với combined criteria`,
        ).toBeGreaterThan(0);
      } else {
        expect(
          await listPage.isNoRecordsFound(),
          `[${tcId}] Phải hiện 'No Records Found'`,
        ).toBe(true);
      }
      console.log(`PASSED: ${tcId}`);
    });
  }

  // EL012: Reset
  for (const [tcId, , searchName, empStatus, jobTitle, subUnit] of filterCSV([
    "SEARCH_RESET",
  ])) {
    test(`${tcId}: Reset clears all search criteria`, async () => {
      console.log(`START: ${tcId} — Reset button`);
      await navigateToEmployeeList();
      const listPage = getListPage();

      const totalBefore = await listPage.getResultRowCount();

      if (!isBlank(searchName))
        await listPage.enterSearchEmployeeNameWithWait(searchName);
      if (!isBlank(empStatus)) await listPage.selectEmploymentStatus(empStatus);
      if (!isBlank(jobTitle)) await listPage.selectJobTitle(jobTitle);
      if (!isBlank(subUnit)) await listPage.selectSubUnit(subUnit);

      await listPage.clickReset();

      const totalAfter = await listPage.getResultRowCount();
      expect(
        totalAfter,
        `[${tcId}] Sau Reset phải về đủ ${totalBefore} record (actual: ${totalAfter})`,
      ).toBe(totalBefore);
      console.log(`PASSED: ${tcId} — ${totalAfter} records`);
    });
  }
  // SORT TESTS — EL013-EL024
  for (const [tcId, , , , , , sortCol, sortDir] of filterCSV(["SORT"])) {
    test(`${tcId}: Sort '${sortCol}' ${sortDir}`, async () => {
      console.log(`START: ${tcId} — Sort col='${sortCol}' dir='${sortDir}'`);
      await navigateToEmployeeList();
      const listPage = getListPage();

      const column = parseSortColumn(sortCol);
      const dataColIndex = getDataColIndex(column);

      if (sortDir.toUpperCase() === "ASC") {
        await listPage.sortColumnAscending(column);
      } else {
        await listPage.sortColumnDescending(column);
      }

      await listPage.waitForTableToLoad();
      const after = await listPage.getColumnValues(dataColIndex);
      assertSortOrder(tcId, after, sortDir, sortCol);
      console.log(`PASSED: ${tcId} — col='${sortCol}' sorted '${sortDir}'`);
    });
  }
  // --- KHỐI ACTIONS (EL025, EL026, EL027, EL034) ---
  // Lưu ý: Mình dùng vòng lặp để xử lý các case có luồng đi giống nhau
  const actionTypes = [
    "EDIT_ICON",
    "DELETE_POPUP",
    "DELETE_CANCEL",
    "DELETE_CONFIRM",
  ];
  for (const row of filterCSV(actionTypes)) {
    const [tcId, testType, searchName] = row;

    test(`${tcId}: ${testType} — '${searchName}'`, async () => {
      console.log(`START: ${tcId} — ${testType}`);
      await navigateToEmployeeList();
      const lp = getListPage();

      await lp.enterSearchEmployeeNameWithWait(searchName);
      await lp.clickSearchWithWait();

      const countBefore = await lp.getResultRowCount();
      if (countBefore === 0) return; // Nếu không thấy data thì skip

      if (testType === "EDIT_ICON") {
        await sharedPage
          .locator("(//button[.//i[contains(@class,'bi-pencil')]])[1]")
          .click();
        await expect(sharedPage).toHaveURL(/.*viewPersonalDetails/);
      } else {
        // Luồng Delete
        await lp.clickDeleteFirstRecordWithWait();
        if (testType === "DELETE_POPUP") {
          expect(
            await sharedPage
              .locator("//button[contains(.,'Yes, Delete')]")
              .isVisible(),
          ).toBe(true);
          await lp.cancelDelete(); // Đóng popup lại để kết thúc test
        } else if (testType === "DELETE_CANCEL") {
          await lp.cancelDelete();
          expect(await lp.getResultRowCount()).toBe(countBefore);
        } else if (testType === "DELETE_CONFIRM") {
          await lp.confirmDeleteWithWait();
          const toast = await lp.waitForSuccessToast();
          expect(toast.toLowerCase()).toContain("success");
        }
      }
    });
  } // <--- Kết thúc vòng lặp Actions

  // --- KHỐI CÁC CASE ĐỘC LẬP (EL028 - EL036) ---
  // Các case này có logic riêng biệt nên viết tách ra cho dễ quản lý

  test("EL028: Search by Employee ID", async () => {
    const lp = getListPage();
    await lp.navigateTo();
    const values = await lp.getColumnValues(COL_ID);
    if (values.length > 0) {
      await lp.enterSearchEmployeeId(values[0]);
      await lp.clickSearchWithWait();
      const results = await lp.getColumnValues(COL_ID);
      expect(results[0]).toBe(values[0]);
    }
  });

  test("EL029: Search Name is case-insensitive", async () => {
    const lp = getListPage();
    await lp.navigateTo();
    await lp.enterSearchEmployeeNameWithWait("vien");
    await lp.clickSearchWithWait();
    expect(await lp.getResultRowCount()).toBeGreaterThan(0);
  });

  test("EL030: Sort correctly on filtered results", async () => {
    const lp = getListPage();
    await lp.navigateTo();
    await lp.enterSearchEmployeeNameWithWait("n");
    await lp.clickSearchWithWait();
    await lp.sortColumnAscending("FIRST_NAME");
    const values = await lp.getColumnValues(COL_FIRST_NAME);
    assertSortOrder("EL030", values, "ASC", "FIRST_NAME");
  });

  test("EL031: Verify Bulk Delete button hidden by default", async () => {
    const lp = getListPage();
    await lp.navigateTo();
    expect(await lp.isDeleteSelectedVisible()).toBe(false);
  });

  test("EL032: Verify Select All selects all records", async () => {
    const lp = getListPage();
    await lp.navigateTo();
    await lp.clickSelectAllCheckbox();
    expect(await lp.isDeleteSelectedVisible()).toBe(true);
  });
  test("EL033: Pagination check", async () => {
    const lp = getListPage();
    await lp.navigateTo();
    const text = await lp.getPaginationText();
    console.log("Pagination info:", text);
  });
  test("EL035: Bulk delete — Xóa nhiều nhân viên bằng Checkbox", async () => {
    const lp = getListPage();
    await createEmployee("Quang", "", "Tran");
    await lp.navigateTo();
    await lp.clickSelectAllCheckbox();
    await lp.clickDeleteSelected();
    await lp.confirmDeleteWithWait();
    expect(await lp.waitForSuccessToast()).toContain("Success");
  });

  test("EL036: Admin row has no delete icon", async () => {
    await navigateToEmployeeList();
    const adminRow = sharedPage.locator("role=row").filter({ hasText: "0001" });
    expect(await adminRow.locator("i.bi-trash").count()).toBe(0);
  });
});
