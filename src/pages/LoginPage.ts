import { Page, Locator, expect } from "@playwright/test";

export class LoginPage {
  private readonly page: Page;
  private readonly txtUsername: Locator;
  private readonly txtPassword: Locator;
  private readonly btnLogin: Locator;
  private readonly lblErrorMessage: Locator;
  private readonly lblUsernameRequired: Locator;
  private readonly lblPasswordRequired: Locator;

  constructor(page: Page) {
    this.page = page;
    this.txtUsername = page.locator('[name="username"]');
    this.txtPassword = page.locator('[name="password"]');
    this.btnLogin = page.locator("button[type='submit']");
    this.lblErrorMessage = page.locator(".oxd-alert-content-text");
    this.lblUsernameRequired = page.locator(
      "//input[@name='username']/parent::div/following-sibling::span",
    );
    this.lblPasswordRequired = page.locator(
      "//input[@name='password']/parent::div/following-sibling::span",
    );
  }
  async login(username: string, password: string): Promise<void> {
    await this.txtUsername.fill(username);
    await this.txtPassword.fill(password);
    await this.btnLogin.click();
  }

  async enterUsername(username: string): Promise<void> {
    await this.txtUsername.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.txtPassword.fill(password);
  }

  async clickLogin(): Promise<void> {
    await this.btnLogin.click();
  }

  async getErrorMessage(): Promise<string> {
    return await this.lblErrorMessage.innerText();
  }

  async getUsernameRequiredError(): Promise<string> {
    return await this.lblUsernameRequired.innerText();
  }

  async getPasswordRequiredError(): Promise<string> {
    return await this.lblPasswordRequired.innerText();
  }
}
