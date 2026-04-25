import { Locator, Page } from "@playwright/test";

export async function waitForSpinner(
  page: Page,
  timeout = 20_000,
): Promise<void> {
  const spinner = page.locator("//div[contains(@class,'oxd-loading-spinner')]");
  try {
    await spinner.waitFor({ state: "hidden", timeout });
  } catch {}
}

export async function waitForSuccessToast(
  page: Page,
  timeout = 15_000,
): Promise<string> {
  const toast = page.locator(
    "//div[contains(@class,'oxd-toast--success')] | " +
      "//p[contains(@class,'oxd-toast-content-text') and contains(text(),'Successfully')]",
  );
  try {
    await toast.waitFor({ state: "visible", timeout });
    return (await toast.innerText()).trim();
  } catch {
    return "";
  }
}

export async function getVisibleText(
  locator: Locator,
  timeout = 10_000,
): Promise<string> {
  try {
    await locator.waitFor({ state: "visible", timeout });
    return (await locator.innerText()).trim();
  } catch {
    return "";
  }
}

export async function waitForListbox(
  page: Page,
  timeout = 3_000,
): Promise<void> {
  const listbox = page.locator("//div[@role='listbox']");
  await listbox.waitFor({ state: "visible", timeout });
}

export async function selectAutocomplete(
  page: Page,
  keyword: string,
  timeout = 5_000,
): Promise<void> {
  const options = page.locator(
    "//div[contains(@class,'oxd-autocomplete-option')]",
  );
  try {
    await options.first().waitFor({ state: "visible", timeout });
    const all = await options.all();
    for (const opt of all) {
      const text = await opt.innerText();
      if (text.toLowerCase().includes(keyword.toLowerCase())) {
        await opt.click();
        return;
      }
    }
    if (all.length > 0) await all[0].click();
  } catch {}
}
