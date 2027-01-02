import { expect, type Page } from "@playwright/test";

export async function selectWatchAgentProfile(
  page: Page,
  pickerId: string,
  agentProfileId: string,
  mobile: boolean,
) {
  const trigger = page.getByTestId(pickerId);
  if (mobile) await trigger.tap();
  else await trigger.click();
  const option = page
    .getByTestId(`${pickerId}-dropdown`)
    .getByRole("option")
    .and(page.locator(`[data-value="${agentProfileId}"]`));
  await expect(option).toBeVisible();
  if (mobile) await option.tap();
  else await option.click();
}
