import { Page, Locator } from "@playwright/test";
export class AddEmployeePage {
  private readonly page: Page;

  private readonly txtFirstName: Locator;
  private readonly txtMiddleName: Locator;
  private readonly txtLastName: Locator;
  private readonly txtEmployeeId: Locator;
  private readonly btnSave: Locator;
  private readonly btnCancel: Locator;
  private readonly fileAvatar: Locator;

  private readonly lblFirstNameError: Locator;
  private readonly lblMiddleNameError: Locator;
  private readonly lblLastNameError: Locator;
  private readonly lblEmployeeIdError: Locator;
  private readonly lblAvatarError: Locator;
  private readonly lblUsernameError: Locator;
  private readonly lblPasswordError: Locator;
  private readonly lblConfirmPwdError: Locator;
  private readonly lblPasswordStrength: Locator;

  private readonly toggleLoginDetails: Locator;
  private readonly txtUsername: Locator;
  private readonly txtPassword: Locator;
  private readonly txtConfirmPassword: Locator;

  private readonly radioDisabled: Locator;
  private readonly radioEnabled: Locator;

  constructor(page: Page) {
    this.page = page;

    this.txtFirstName = page.locator('[name="firstName"]');
    this.txtMiddleName = page.locator('[name="middleName"]');
    this.txtLastName = page.locator('[name="lastName"]');
    this.txtEmployeeId = page.locator(
      "//label[text()='Employee Id']/../following-sibling::div/input",
    );
    this.btnSave = page.locator("button[type='submit']");
    this.btnCancel = page.locator("button[type='button']", {
      hasText: "Cancel",
    });
    this.fileAvatar = page.locator("input[type='file']");

    this.lblFirstNameError = page.locator(
      "//input[@name='firstName']/parent::div/following-sibling::span",
    );
    this.lblMiddleNameError = page.locator(
      "//input[@name='middleName']/parent::div/following-sibling::span",
    );
    this.lblLastNameError = page.locator(
      "//input[@name='lastName']/parent::div/following-sibling::span",
    );
    this.lblEmployeeIdError = page.locator(
      "//label[text()='Employee Id']/../following-sibling::div/following-sibling::span",
    );
    this.lblAvatarError = page.locator(".oxd-input-field-error-message");
    this.lblUsernameError = page.locator(
      "//label[text()='Username']/../following-sibling::div/following-sibling::span",
    );
    this.lblPasswordError = page.locator(
      "//label[text()='Password']/../following-sibling::div/following-sibling::span",
    );
    this.lblConfirmPwdError = page.locator(
      "//label[text()='Confirm Password']/../following-sibling::div/following-sibling::span",
    );
    this.lblPasswordStrength = page.locator(
      "//div[contains(@class,'oxd-password-input--strength-indicator')]//p",
    );
    this.toggleLoginDetails = page.locator(".oxd-switch-input");
    this.txtUsername = page.locator(
      "//label[text()='Username']/../following-sibling::div/input",
    );
    this.txtPassword = page.locator(
      "//label[text()='Password']/../following-sibling::div/input",
    );
    this.txtConfirmPassword = page.locator(
      "//label[text()='Confirm Password']/../following-sibling::div/input",
    );
    this.radioDisabled = page.locator("//label[text()='Disabled']");
    this.radioEnabled = page.locator("//label[text()='Enabled']");
  }

  // Form fill methods
  async enterFirstName(firstName: string): Promise<void> {
    await this.txtFirstName.fill(firstName);
  }

  async enterMiddleName(middleName: string): Promise<void> {
    await this.txtMiddleName.fill(middleName);
  }

  async enterLastName(lastName: string): Promise<void> {
    await this.txtLastName.fill(lastName);
  }

  async enterEmployeeId(employeeId: string): Promise<void> {
    await this.txtEmployeeId.click({ clickCount: 3 });
    await this.txtEmployeeId.press("Delete");
    if (employeeId) {
      await this.txtEmployeeId.fill(employeeId);
    }
  }

  async uploadAvatar(absoluteFilePath: string): Promise<void> {
    if (absoluteFilePath) {
      await this.fileAvatar.setInputFiles(absoluteFilePath);
    }
  }
  async waitForAvatarFeedback(timeout = 5_000): Promise<void> {
    const errorMsg = this.lblAvatarError;
    const avatarPreview = this.page.locator(
      "//div[contains(@class,'employee-image-preview')] | //img[contains(@class,'profile-pic')]",
    );

    await Promise.race([
      errorMsg.waitFor({ state: "visible", timeout }).catch(() => {}),
      avatarPreview.waitFor({ state: "visible", timeout }).catch(() => {}),
      this.page.waitForLoadState("networkidle").catch(() => {}),
    ]);
  }
  // Login Details
  async turnOnLoginDetails(): Promise<void> {
    await this.toggleLoginDetails.click();
  }

  async enterUsername(username: string): Promise<void> {
    await this.txtUsername.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.txtPassword.fill(password);
  }

  async enterConfirmPassword(confirmPassword: string): Promise<void> {
    await this.txtConfirmPassword.fill(confirmPassword);
  }

  async selectStatusDisabled(): Promise<void> {
    await this.radioDisabled.click();
  }

  async selectStatusEnabled(): Promise<void> {
    await this.radioEnabled.click();
  }
  async clickSave(): Promise<void> {
    await this.btnSave.click();
  }

  async clickCancel(): Promise<void> {
    await this.btnCancel.click();
  }
  async getFirstNameError(): Promise<string> {
    return await this.lblFirstNameError.innerText();
  }

  async getMiddleNameError(): Promise<string> {
    return await this.lblMiddleNameError.innerText();
  }

  async getLastNameError(): Promise<string> {
    return await this.lblLastNameError.innerText();
  }

  async getEmployeeIdError(): Promise<string> {
    return await this.lblEmployeeIdError.innerText();
  }

  async getAvatarError(): Promise<string> {
    try {
      return await this.lblAvatarError.innerText();
    } catch {
      return "";
    }
  }
  async getUsernameError(): Promise<string> {
    try {
      await this.lblUsernameError.waitFor({ state: "visible", timeout: 5_000 });
      return (await this.lblUsernameError.innerText()).trim();
    } catch {
      return "";
    }
  }

  async getPasswordError(): Promise<string> {
    try {
      await this.lblPasswordError.waitFor({ state: "visible", timeout: 5_000 });
      return (await this.lblPasswordError.innerText()).trim();
    } catch {
      return "";
    }
  }

  async getConfirmPasswordError(): Promise<string> {
    try {
      await this.lblConfirmPwdError.waitFor({
        state: "visible",
        timeout: 5_000,
      });
      return (await this.lblConfirmPwdError.innerText()).trim();
    } catch {
      return "";
    }
  }

  async getPasswordStrengthText(): Promise<string> {
    return await this.lblPasswordStrength.innerText();
  }
}
