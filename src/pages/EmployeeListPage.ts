import { Page, Locator } from "@playwright/test";
export type SortColumn =
  | "ID"
  | "FIRST_NAME"
  | "LAST_NAME"
  | "JOB_TITLE"
  | "EMP_STATUS"
  | "SUB_UNIT";

export class EmployeeListPage {
  private readonly page: Page;

  private static readonly EMPLOYEE_LIST_URL =
    "/web/index.php/pim/viewEmployeeList";

  private readonly txtEmployeeName: Locator;
  private readonly ddlEmploymentStatus: Locator;
  private readonly ddlJobTitle: Locator;
  private readonly ddlSubUnit: Locator;
  private readonly btnSearch: Locator;
  private readonly btnReset: Locator;

  private readonly lblNoRecords: Locator;

  private readonly btnDeleteFirstRecord: Locator;
  private readonly btnConfirmDelete: Locator;
  private readonly btnCancelDelete: Locator;
  private readonly btnDeleteSelected: Locator;
  private readonly toastSuccess: Locator;

  private readonly sortIconId: Locator;
  private readonly sortIconFirstName: Locator;
  private readonly sortIconLastName: Locator;
  private readonly sortIconJobTitle: Locator;
  private readonly sortIconEmpStatus: Locator;
  private readonly sortIconSubUnit: Locator;
  private readonly sortOptionAscending: Locator;
  private readonly sortOptionDescending: Locator;

  private readonly txtEmployeeId: Locator;
  private readonly btnPaginationNext: Locator;
  private readonly chkSelectAll: Locator;
  private readonly lblPaginationText: Locator;
  constructor(page: Page) {
    this.page = page;

    this.txtEmployeeName = page.locator(
      "//label[text()='Employee Name']/../following-sibling::div//input",
    );
    this.ddlEmploymentStatus = page.locator(
      "//label[normalize-space()='Employment Status']/ancestor::div[contains(@class,'oxd-input-group')]//div[@class='oxd-select-text-input']",
    );

    this.ddlJobTitle = page.locator(
      "//label[normalize-space()='Job Title']/ancestor::div[contains(@class,'oxd-input-group')]//div[@class='oxd-select-text-input']",
    );

    this.ddlSubUnit = page.locator(
      "//label[normalize-space()='Sub Unit']/ancestor::div[contains(@class,'oxd-input-group')]//div[@class='oxd-select-text-input']",
    );

    this.btnSearch = page.locator(
      "//button[@type='submit' and normalize-space()='Search']",
    );
    this.btnReset = page.locator("//button[normalize-space()='Reset']");

    this.lblNoRecords = page.locator(
      "//span[normalize-space()='No Records Found']",
    );

    this.btnDeleteFirstRecord = page.locator(
      "(//button[.//i[contains(@class, 'bi-trash')]])[1]",
    );
    this.btnConfirmDelete = page.locator(
      "//button[contains(normalize-space(),'Yes, Delete')]",
    );
    this.btnCancelDelete = page.locator(
      "//button[contains(normalize-space(),'No, Cancel')]",
    );
    this.btnDeleteSelected = page.locator(
      "//button[contains(normalize-space(), 'Delete Selected')]",
    );

    this.toastSuccess = page.locator(
      "//div[contains(@class,'oxd-toast--success')]",
    );

    this.sortIconId = page.locator(
      "//div[contains(@class,'oxd-table-header-cell') and contains(., 'Id')]//i[contains(@class,'oxd-table-header-sort-icon')]",
    );
    this.sortIconFirstName = page.locator(
      "//div[contains(@class,'oxd-table-header-cell') and contains(., 'First (& Middle) Name')]//i[contains(@class,'oxd-table-header-sort-icon')]",
    );
    this.sortIconLastName = page.locator(
      "//div[contains(@class,'oxd-table-header-cell') and contains(., 'Last Name')]//i[contains(@class,'oxd-table-header-sort-icon')]",
    );
    this.sortIconJobTitle = page.locator(
      "//div[contains(@class,'oxd-table-header-cell') and contains(., 'Job Title')]//i[contains(@class,'oxd-table-header-sort-icon')]",
    );
    this.sortIconEmpStatus = page.locator(
      "//div[contains(@class,'oxd-table-header-cell') and contains(., 'Employment Status')]//i[contains(@class,'oxd-table-header-sort-icon')]",
    );
    this.sortIconSubUnit = page.locator(
      "//div[contains(@class,'oxd-table-header-cell') and contains(., 'Sub Unit')]//i[contains(@class,'oxd-table-header-sort-icon')]",
    );
    this.sortOptionAscending = page.locator(
      "//li[contains(@class,'oxd-table-header-sort-dropdown-item') and contains(., 'Ascending')]",
    );
    this.sortOptionDescending = page.locator(
      "//li[contains(@class,'oxd-table-header-sort-dropdown-item') and contains(., 'Descending')]",
    );
    this.txtEmployeeId = page.locator(
      "//label[text()='Employee Id']/../following-sibling::div//input",
    );
    this.btnPaginationNext = page.locator(
      "//button[contains(@class,'pagination-item-link')]//i[contains(@class,'bi-chevron-right')]",
    );
    this.chkSelectAll = page.locator(
      "//div[contains(@class,'oxd-table-header')]//span[contains(@class,'oxd-checkbox-input')]",
    );
    this.lblPaginationText = page.locator(
      ".orangehrm-horizontal-padding .oxd-text--span",
    );
  }

  async navigateTo(): Promise<void> {
    await this.page.goto(EmployeeListPage.EMPLOYEE_LIST_URL);
    await this.waitForTableToLoad();
  }

  async enterSearchEmployeeName(empName: string): Promise<void> {
    await this.txtEmployeeName.fill(empName);
  }
  async enterSearchEmployeeNameWithWait(empName: string): Promise<void> {
    await this.txtEmployeeName.waitFor({ state: "visible" });
    await this.txtEmployeeName.clear();
    await this.txtEmployeeName.fill(empName);

    const autocompleteOptions = this.page.locator(
      "//div[contains(@class,'oxd-autocomplete-option')]",
    );
    try {
      await autocompleteOptions
        .first()
        .waitFor({ state: "visible", timeout: 1_500 });
      await this.txtEmployeeName.press("Escape");
      await autocompleteOptions
        .first()
        .waitFor({ state: "hidden", timeout: 2_000 })
        .catch(() => {});
    } catch {}
  }

  async enterEmployeeNameAndSelect(empName: string): Promise<void> {
    await this.txtEmployeeName.waitFor({ state: "visible" });
    await this.txtEmployeeName.clear();
    await this.txtEmployeeName.fill(empName);
    await this.selectAutocompleteOption(empName);
  }

  async selectEmploymentStatus(status: string): Promise<void> {
    await this.selectDropdownOption(this.ddlEmploymentStatus, status);
  }

  async selectJobTitle(jobTitle: string): Promise<void> {
    await this.selectDropdownOption(this.ddlJobTitle, jobTitle);
  }

  async selectSubUnit(subUnit: string): Promise<void> {
    await this.selectDropdownOption(this.ddlSubUnit, subUnit);
  }

  async clickSearch(): Promise<void> {
    await this.btnSearch.click();
  }

  async clickSearchWithWait(): Promise<void> {
    await this.btnSearch.click();
    await this.waitForTableToLoad();
  }

  async clickReset(): Promise<void> {
    await this.btnReset.click();
    await this.waitForTableToLoad();
  }
  async waitForTableToLoad(): Promise<void> {
    const tableSpinner = this.page.locator(
      "//div[contains(@class,'oxd-loading-spinner')]",
    );
    await tableSpinner
      .waitFor({ state: "hidden", timeout: 10_000 })
      .catch(() => {});

    await Promise.race([
      this.page
        .locator(".oxd-table-body")
        .waitFor({ state: "visible", timeout: 10_000 }),
      this.lblNoRecords.waitFor({ state: "visible", timeout: 10_000 }),
    ]).catch(() => {});

    await this.page.waitForLoadState("domcontentloaded");
  }

  async isNoRecordsFound(): Promise<boolean> {
    await this.waitForTableToLoad();
    return await this.lblNoRecords.isVisible();
  }

  async getResultRowCount(): Promise<number> {
    await this.waitForTableToLoad();
    if (await this.lblNoRecords.isVisible()) return 0;
    return await this.getDataRows().count();
  }
  private getDataRows(): Locator {
    return this.page.locator("role=rowgroup").nth(1).locator("role=row");
  }
  async getColumnValues(colIndex: number): Promise<string[]> {
    await this.waitForTableToLoad();
    const rows = await this.getDataRows().all();
    const values: string[] = [];
    for (const row of rows) {
      const cells = await row.getByRole("cell").all(); // FIX-1
      if (cells.length >= colIndex) {
        const text = (await cells[colIndex - 1].innerText()).trim();
        values.push(text);
      }
    }
    return values;
  }
  async allRowsContainKeyword(
    colIndex: number,
    keyword: string,
  ): Promise<boolean> {
    const values = await this.getColumnValues(colIndex);
    if (values.length === 0) return false;
    return values.every((v) => v.toLowerCase().includes(keyword.toLowerCase()));
  }

  async allRowsHaveExactValue(
    colIndex: number,
    expected: string,
  ): Promise<boolean> {
    const values = await this.getColumnValues(colIndex);
    if (values.length === 0) return false;
    return values.every((v) => v.toLowerCase() === expected.toLowerCase());
  }
  async anyColumnContainsKeyword(
    keyword: string,
    col1Index: number,
    col2Index: number,
  ): Promise<boolean> {
    const lowerKeyword = keyword.toLowerCase();
    await this.waitForTableToLoad();
    const rows = await this.getDataRows().all();

    for (let i = 0; i < rows.length; i++) {
      const cells = await rows[i].getByRole("cell").all(); // FIX-1
      const cell1Text =
        cells.length >= col1Index
          ? (await cells[col1Index - 1].innerText()).trim().toLowerCase()
          : "";
      const cell2Text =
        cells.length >= col2Index
          ? (await cells[col2Index - 1].innerText()).trim().toLowerCase()
          : "";

      if (
        !cell1Text.includes(lowerKeyword) &&
        !cell2Text.includes(lowerKeyword)
      ) {
        console.warn(
          `Dòng ${i + 1} không chứa keyword '${keyword}': ` +
            `col${col1Index}='${cell1Text}' / col${col2Index}='${cell2Text}'`,
        );
        return false;
      }
    }
    return true;
  }

  async deleteFirstRecord(): Promise<void> {
    await this.btnDeleteFirstRecord.click();
  }
  async clickDeleteFirstRecordWithWait(): Promise<void> {
    await this.btnDeleteFirstRecord.waitFor({ state: "visible" });
    await this.btnDeleteFirstRecord.click();
    await this.btnConfirmDelete.waitFor({ state: "visible" });
  }

  async confirmDeleteAction(): Promise<void> {
    await this.btnConfirmDelete.click();
  }

  async confirmDeleteWithWait(): Promise<void> {
    await this.btnConfirmDelete.waitFor({ state: "visible" });
    await this.btnConfirmDelete.click();
  }

  async cancelDelete(): Promise<void> {
    await this.btnCancelDelete.click();
  }

  async clickSelectAllCheckbox(): Promise<void> {
    const selectAll = this.page.locator(
      "//div[contains(@class,'oxd-table-header')]" +
        "//span[contains(@class,'oxd-checkbox-input')]",
    );
    await selectAll.waitFor({ state: "visible", timeout: 10_000 });
    await selectAll.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(300);
    await selectAll.click({ force: true });
    await this.btnDeleteSelected
      .waitFor({ state: "visible", timeout: 5_000 })
      .catch(() => {});
  }

  async clickDeleteSelected(): Promise<void> {
    await this.btnDeleteSelected.waitFor({ state: "visible", timeout: 10_000 });
    await this.btnDeleteSelected.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(300);
    await this.btnDeleteSelected.click({ force: true });
    await this.btnConfirmDelete.waitFor({ state: "visible" });
  }

  async waitForSuccessToast(): Promise<string> {
    try {
      await this.toastSuccess.waitFor({ state: "visible", timeout: 20_000 });
      const toastMsg = this.toastSuccess
        .locator("p.oxd-text--toast-message, .oxd-toast-content-text")
        .first();
      try {
        return (await toastMsg.innerText()).trim();
      } catch {
        return (await this.toastSuccess.innerText()).trim();
      }
    } catch {
      return "";
    }
  }

  async sortColumnAscending(column: SortColumn): Promise<void> {
    await this.openSortDropdown(column);
    await this.clickVisibleOption(this.sortOptionAscending);
    await this.waitForTableToLoad();
  }

  async sortColumnDescending(column: SortColumn): Promise<void> {
    await this.openSortDropdown(column);
    await this.clickVisibleOption(this.sortOptionDescending);
    await this.waitForTableToLoad();
  }

  private async openSortDropdown(column: SortColumn): Promise<void> {
    const icon = this.getSortIcon(column);
    await icon.waitFor({ state: "visible" });
    await icon.scrollIntoViewIfNeeded();
    await this.page.waitForTimeout(300);
    await icon.click();
    await this.sortOptionAscending
      .waitFor({ state: "visible", timeout: 5_000 })
      .catch(() => {});
  }

  private async clickVisibleOption(optionLocator: Locator): Promise<void> {
    const options = await optionLocator.all();
    for (const opt of options) {
      if (await opt.isVisible()) {
        await opt.click({ force: true });
        return;
      }
    }
  }

  private getSortIcon(column: SortColumn): Locator {
    switch (column) {
      case "ID":
        return this.sortIconId;
      case "FIRST_NAME":
        return this.sortIconFirstName;
      case "LAST_NAME":
        return this.sortIconLastName;
      case "JOB_TITLE":
        return this.sortIconJobTitle;
      case "EMP_STATUS":
        return this.sortIconEmpStatus;
      case "SUB_UNIT":
        return this.sortIconSubUnit;
      default:
        return this.sortIconFirstName;
    }
  }
  private async selectAutocompleteOption(empName: string): Promise<void> {
    const autocompleteOptions = this.page.locator(
      "//div[contains(@class,'oxd-autocomplete-option')]",
    );
    try {
      await autocompleteOptions
        .first()
        .waitFor({ state: "visible", timeout: 3_000 });
      const options = await autocompleteOptions.all();

      for (const option of options) {
        const text = (await option.innerText()).trim();
        if (text.toLowerCase() === empName.toLowerCase()) {
          await option.click();
          return;
        }
      }
      for (const option of options) {
        const text = (await option.innerText()).trim();
        if (text.toLowerCase().startsWith(empName.toLowerCase())) {
          await option.click();
          return;
        }
      }
      await this.txtEmployeeName.press("Escape");
    } catch {}
  }

  private async selectDropdownOption(
    ddl: Locator,
    optionText: string,
  ): Promise<void> {
    if (!optionText || optionText.toUpperCase() === "N/A") return;
    await ddl.click();
    const option = this.page.locator(
      `//div[@role='listbox']//span[normalize-space()='${optionText}']`,
    );
    await option.waitFor({ state: "visible", timeout: 5_000 });
    await option.click();
  }

  async enterSearchEmployeeId(id: string): Promise<void> {
    await this.txtEmployeeId.fill(id);
  }

  async isDeleteSelectedVisible(): Promise<boolean> {
    return await this.btnDeleteSelected.isVisible();
  }

  async clickNextPage(): Promise<void> {
    await this.btnPaginationNext.click();
    await this.waitForTableToLoad();
  }

  async getPaginationText(): Promise<string> {
    return (await this.lblPaginationText.innerText()).trim();
  }
}
