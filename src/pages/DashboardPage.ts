import { Page, Locator } from "@playwright/test";
export class DashboardPage {
  private readonly page: Page;
  private readonly menuPIM: Locator;
  private readonly userDropdown: Locator;
  private readonly linkLogout: Locator;
  constructor(page: Page) {
    this.page = page;

    this.menuPIM = page.locator("//span[text()='PIM']/parent::a");
    this.userDropdown = page.locator(".oxd-userdropdown-tab");
    this.linkLogout = page.locator("//a[text()='Logout']");
  }

  async clickMenuPIM(): Promise<void> {
    await this.menuPIM.click();
  }
  async logout(): Promise<void> {
    await this.userDropdown.click();
    await this.linkLogout.click();
  }
}
