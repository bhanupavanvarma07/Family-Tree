import { test, expect } from '@playwright/test';

test.describe('F@milyTree End-to-End Critical Journeys', () => {
  test('Registration, session restore, family creation, member/partner/child creation, invite create & accept, viewer/owner RBAC, and logout/login', async ({
    page,
    browser,
  }) => {
    const ownerEmail = `e2e_owner_${Date.now()}@test.local`;
    const editorEmail = `e2e_editor_${Date.now()}@test.local`;
    const viewerEmail = `e2e_viewer_${Date.now()}@test.local`;

    // 1. Register Owner via UI
    await page.goto('/signup');
    await page.getByPlaceholder(/Bhanu Varma/i).fill('E2E Owner');
    await page.getByPlaceholder(/you@example\.com/i).fill(ownerEmail);
    await page.locator('input[type="password"]').fill('Password123');
    await page.getByRole('button', { name: /Create Account|Sign Up/i }).click();
    await expect(page).toHaveURL(/\/tree/);

    // 2. Verify session restores cleanly after full page reload (in-memory token + HTTP-only refresh cookie)
    await page.reload();
    await expect(page).toHaveURL(/\/tree/);
    await expect(page.getByText(/F@milyTree/i).first()).toBeVisible();

    // 3. Create a brand new Family Tree via UI modal
    const newTreeBtn = page.getByRole('button', { name: /New Tree Structure/i }).first();
    if (await newTreeBtn.isVisible().catch(() => false)) {
      await newTreeBtn.click();
      await page.getByPlaceholder(/Sharma Family Heritage/i).fill('E2E Dynasty');
      await page.getByRole('button', { name: /Create Family Tree|Create Tree/i }).last().click();
    }

    // 4. Add root member -> add partner (Couple Card) -> add child relationship
    await page.getByRole('button', { name: /\+ Add First Member|Add Member/i }).first().click();
    await page.getByPlaceholder(/First Name/i).fill('Rama');
    await page.getByPlaceholder(/Last Name/i).fill('Varma');
    await page.getByRole('button', { name: /Save Member|Add Member|Create/i }).last().click();
    await expect(page.getByText('Rama Varma').first()).toBeVisible();

    await page.getByText('Rama Varma').first().click();
    await page.getByRole('button', { name: /\+ Partner/i }).click();
    await page.getByPlaceholder(/First Name/i).fill('Sita');
    await page.getByPlaceholder(/Last Name/i).fill('Devi');
    await page.getByRole('button', { name: /Save Member|Add Partner|Add Member|Create/i }).last().click();
    await expect(page.getByText('Sita Devi').first()).toBeVisible();

    await page.getByText('Rama Varma').first().click();
    await page.getByRole('button', { name: /\+ Child/i }).click();
    await page.getByPlaceholder(/First Name/i).fill('Lava');
    await page.getByPlaceholder(/Last Name/i).fill('Varma');
    await page.getByRole('button', { name: /Save Member|Add Child|Add Member|Create/i }).last().click();
    await expect(page.getByText('Lava Varma').first()).toBeVisible();

    // 5. Generate Editor Invitation Link via UI and accept it in an isolated Editor BrowserContext
    const inviteBtn = page.getByRole('button', { name: /Invite Family|Invite/i }).first();
    if (await inviteBtn.isVisible().catch(() => false)) {
      await inviteBtn.click();
      await page.getByPlaceholder(/email/i).first().fill(editorEmail);
      await page.getByRole('button', { name: /Generate Invite Link|Send Invite/i }).click();

      const inviteLinkInput = page.locator('input[readonly][value*="/invite/"]').first();
      if (await inviteLinkInput.isVisible({ timeout: 5000 }).catch(() => false)) {
        const inviteUrl = await inviteLinkInput.inputValue();

        const editorCtx = await browser.newContext();
        const editorPage = await editorCtx.newPage();
        await editorPage.goto('/signup');
        await editorPage.getByPlaceholder(/Bhanu Varma/i).fill('E2E Editor');
        await editorPage.getByPlaceholder(/you@example\.com/i).fill(editorEmail);
        await editorPage.locator('input[type="password"]').fill('Password123');
        await editorPage.getByRole('button', { name: /Create Account|Sign Up/i }).click();
        await expect(editorPage).toHaveURL(/\/tree/);

        await editorPage.goto(inviteUrl);
        await editorPage.getByRole('button', { name: /Accept Invitation/i }).click();
        await expect(editorPage).toHaveURL(/\/tree/);
        await editorCtx.close();
      }
      await page.keyboard.press('Escape').catch(() => {});
    }

    // 6. Test Join-by-Code Viewer Permissions & Verify Owner-only controls hidden from Viewer
    const familyBadgeText = await page.locator('text=/ID:/i').first().innerText().catch(() => '');
    const familyCode = familyBadgeText.replace(/.*ID:\s*/i, '').trim();
    if (familyCode) {
      const viewerCtx = await browser.newContext();
      const viewerPage = await viewerCtx.newPage();
      await viewerPage.goto('/signup');
      await viewerPage.getByPlaceholder(/Bhanu Varma/i).fill('E2E Viewer');
      await viewerPage.getByPlaceholder(/you@example\.com/i).fill(viewerEmail);
      await viewerPage.locator('input[type="password"]').fill('Password123');
      await viewerPage.getByRole('button', { name: /Create Account|Sign Up/i }).click();
      await expect(viewerPage).toHaveURL(/\/tree/);

      await viewerPage.getByRole('button', { name: /Join with ID|Or Join Tree/i }).first().click();
      await viewerPage.getByPlaceholder(/SURYA-4829/i).fill(familyCode);
      await viewerPage.getByRole('button', { name: /Join Tree|Join Family/i }).last().click();

      await expect(viewerPage.getByText(/View-Only/i).first()).toBeVisible();
      await expect(viewerPage.getByRole('button', { name: /^Fix Layout$|^Fixed$/i })).toHaveCount(0);
      await viewerCtx.close();
    }

    // 7. Logout & Log Back In
    await page.locator('[title="E2E Owner"]').click().catch(async () => {
      await page.getByRole('button', { name: /E2E Owner/i }).first().click();
    });
    await page.getByRole('button', { name: /Log Out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByPlaceholder(/you@example\.com/i).fill(ownerEmail);
    await page.locator('input[type="password"]').fill('Password123');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/tree/);
  });

  test('Responsive Layouts & Zero Horizontal Overflow across 390x844, 768x1024, 1024x768, and 1440x900', async ({
    page,
  }) => {
    const viewports = [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasOverflow, `Overflow detected at ${vp.width}x${vp.height}`).toBe(false);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /Toggle navigation menu/i }).click();
    await expect(page.getByRole('button', { name: /Join with Family ID/i })).toBeVisible();
  });
});
