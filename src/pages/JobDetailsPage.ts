import { Page, Locator } from "@playwright/test";
export class JobDetailsPage {
  private readonly page: Page;

  private readonly tabJob: Locator;
  private readonly txtJoinedDate: Locator;
  private readonly lblJoinedDateError: Locator;
  private readonly drpJobTitle: Locator;
  private readonly drpJobCategory: Locator;
  private readonly drpSubUnit: Locator;
  private readonly drpLocation: Locator;
  private readonly drpEmploymentStatus: Locator;
  private readonly toggleContractDetails: Locator;
  private readonly toggleContractSpan: Locator;
  private readonly txtContractStartDate: Locator;
  private readonly txtContractEndDate: Locator;
  private readonly fileUploaderContract: Locator;
  private readonly lblContractStartError: Locator;
  private readonly lblContractEndError: Locator;
  private readonly lblContractFileError: Locator;
  private readonly btnSave: Locator;
  private readonly toastSuccess: Locator;

  constructor(page: Page) {
    this.page = page;

    this.tabJob = page.locator("//a[normalize-space()='Job']");

    this.txtJoinedDate = page.locator(
      "//label[normalize-space()='Joined Date']/../following-sibling::div//input",
    );
    this.lblJoinedDateError = page.locator(
      "//label[normalize-space()='Joined Date']/../following-sibling::div/following-sibling::span",
    );
    this.drpJobTitle = page.locator(
      "//label[normalize-space()='Job Title']/../following-sibling::div//div[contains(@class,'oxd-select-text-input')]",
    );
    this.drpJobCategory = page.locator(
      "//label[normalize-space()='Job Category']/../following-sibling::div//div[contains(@class,'oxd-select-text-input')]",
    );
    this.drpSubUnit = page.locator(
      "//label[normalize-space()='Sub Unit']/../following-sibling::div//div[contains(@class,'oxd-select-text-input')]",
    );
    this.drpLocation = page.locator(
      "//label[normalize-space()='Location']/../following-sibling::div//div[contains(@class,'oxd-select-text-input')]",
    );
    this.drpEmploymentStatus = page.locator(
      "//label[normalize-space()='Employment Status']/../following-sibling::div//div[contains(@class,'oxd-select-text-input')]",
    );
    this.toggleContractDetails = page.locator(
      "//p[text()='Include Employment Contract Details']/following-sibling::div//input[@type='checkbox']",
    );
    this.toggleContractSpan = page.locator(
      "//p[text()='Include Employment Contract Details']/following-sibling::div//span[contains(@class, 'oxd-switch-input')]",
    );
    this.txtContractStartDate = page.locator(
      "//label[normalize-space()='Contract Start Date']/../following-sibling::div//input",
    );
    this.txtContractEndDate = page.locator(
      "//label[normalize-space()='Contract End Date']/../following-sibling::div//input",
    );
    this.fileUploaderContract = page.locator("//input[@type='file']");
    this.lblContractStartError = page.locator(
      "//label[normalize-space()='Contract Start Date']/../following-sibling::div/following-sibling::span",
    );
    this.lblContractEndError = page.locator(
      "//label[normalize-space()='Contract End Date']/../following-sibling::div/following-sibling::span",
    );
    this.lblContractFileError = page.locator(
      "//input[@type='file']/ancestor::div[contains(@class,'oxd-input-group')]//span[contains(@class,'oxd-input-field-error-message')] | " +
        "//div[contains(@class,'oxd-file-div')]/following-sibling::span",
    );
    this.btnSave = page.locator("//button[@type='submit']");
    this.toastSuccess = page.locator(
      "//div[contains(@class,'oxd-toast--success')] | " +
        "//p[contains(@class,'oxd-toast-content-text') and contains(normalize-space(),'Successfully')]",
    );
  }
  async clickJobTab(): Promise<void> {
    await this.tabJob.click();
    await this.page.waitForURL("**/viewJobDetails**", { timeout: 15_000 });
  }

  async enterJoinedDate(date: string): Promise<void> {
    await this.txtJoinedDate.fill(date);
    await this.txtJoinedDate.press("Tab");
  }

  async selectJobTitle(value: string): Promise<void> {
    await this.selectDropdownOption(this.drpJobTitle, value);
  }

  async selectJobCategory(value: string): Promise<void> {
    await this.selectDropdownOption(this.drpJobCategory, value);
  }

  async selectSubUnit(value: string): Promise<void> {
    await this.selectDropdownOption(this.drpSubUnit, value);
  }

  async selectLocation(value: string): Promise<void> {
    await this.selectDropdownOption(this.drpLocation, value);
  }

  async selectEmploymentStatus(value: string): Promise<void> {
    await this.selectDropdownOption(this.drpEmploymentStatus, value);
  }

  async turnOnContractDetailsToggle(): Promise<void> {
    const isOn = await this.isContractToggleOn();
    if (!isOn) {
      await this.toggleContractSpan.click();
      await this.page
        .locator("//label[normalize-space()='Contract Start Date']")
        .waitFor({ state: "visible", timeout: 5_000 });
    }
  }

  async isContractToggleOn(): Promise<boolean> {
    return await this.toggleContractDetails.isChecked();
  }

  async turnOffContractDetailsToggle(): Promise<void> {
    const isOn = await this.isContractToggleOn();
    if (isOn) {
      await this.toggleContractSpan.click();
      await this.page
        .locator("//label[normalize-space()='Contract Start Date']")
        .waitFor({ state: "hidden", timeout: 5_000 });
    }
  }

  async isCancelButtonVisible(): Promise<boolean> {
    return await this.page
      .locator("//button[normalize-space()='Cancel']")
      .isVisible();
  }

  async clickCancel(): Promise<void> {
    const btnCancel = this.page.locator(
      "//button[@type='button' and normalize-space()='Cancel']",
    );
    await btnCancel.click();
  }

  async enterContractStartDate(date: string): Promise<void> {
    await this.enterDateField(this.txtContractStartDate, date);
  }

  async enterContractEndDate(date: string): Promise<void> {
    await this.enterDateField(this.txtContractEndDate, date);
  }

  async uploadContractFile(filePath: string): Promise<void> {
    const replaceCurrentRadio = this.page.locator(
      "//label[normalize-space()='Replace Current']/span",
    );
    if (await replaceCurrentRadio.isVisible()) {
      await replaceCurrentRadio.click();
      await this.fileUploaderContract.waitFor({
        state: "attached",
        timeout: 3_000,
      });
    }

    await this.fileUploaderContract.waitFor({
      state: "attached",
      timeout: 5_000,
    });
    await this.fileUploaderContract.setInputFiles(filePath);
  }

  async clickSave(): Promise<void> {
    await this.btnSave.click();
  }

  async waitForSuccessToast(): Promise<string> {
    const toastMessage = this.page.locator(".oxd-text--toast-message").last();
    await toastMessage.waitFor({ state: "visible", timeout: 15000 });
    return (await toastMessage.innerText()).trim();
  }
  async getJoinedDateErrorMessage(): Promise<string> {
    return await this.getErrorText(this.lblJoinedDateError);
  }

  async getContractStartDateErrorMessage(): Promise<string> {
    return await this.getErrorText(this.lblContractStartError);
  }

  async getContractEndDateErrorMessage(): Promise<string> {
    return await this.getErrorText(this.lblContractEndError);
  }

  async getContractFileErrorMessage(): Promise<string> {
    return await this.getErrorText(this.lblContractFileError);
  }

  async selectDropdownOption(
    trigger: Locator,
    optionText: string,
  ): Promise<void> {
    if (
      !optionText ||
      optionText.trim() === "" ||
      optionText.toUpperCase() === "N/A"
    )
      return;

    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();

    const listbox = this.page.locator("//div[@role='listbox']");
    try {
      await listbox.waitFor({ state: "visible", timeout: 3_000 });
    } catch {
      await trigger.click();
      await listbox.waitFor({ state: "visible", timeout: 3_000 });
    }

    const option = this.page.locator(
      `//div[@role='listbox']//div[@role='option' and contains(., '${optionText}')]`,
    );
    await option.scrollIntoViewIfNeeded();

    try {
      await option.click();
    } catch {
      await option.click({ force: true });
    }

    try {
      await listbox.waitFor({ state: "hidden", timeout: 2_000 });
    } catch {
      await trigger.press("Escape");
    }
  }

  private async enterDateField(locator: Locator, date: string): Promise<void> {
    await locator.fill(date);
    await locator.press("Tab");
  }

  private async getErrorText(locator: Locator): Promise<string> {
    try {
      await locator.waitFor({ state: "visible", timeout: 10_000 });
      return (await locator.innerText()).trim();
    } catch {
      return "";
    }
  }
}
