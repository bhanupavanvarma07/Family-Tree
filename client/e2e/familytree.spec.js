import { test, expect } from '@playwright/test';

test.describe('F@milyTree End-to-End Critical Journeys', () => {
  test('Registration, session restore, family creation, member/partner/child creation, invite create & accept, viewer/owner RBAC, and logout/login', async ({
    page,
    browser,
    isMobile,
  }) => {
    test.skip(
      isMobile,
      'Desktop workflow uses desktop Dock and header controls; mobile navigation is tested in the mobile responsive suite.'
    );
    test.setTimeout(120_000);

    const runId = Date.now();
    const ownerEmail = `e2e.owner.${runId}@example.com`;
    const editorEmail = `e2e.editor.${runId}@example.com`;
    const viewerEmail = `e2e.viewer.${runId}@example.com`;

    // 1. Register Owner via UI
    await page.goto('/signup');
    await page.getByPlaceholder('e.g. Anand Sharma').fill('E2E Owner');
    await page.getByPlaceholder('name@example.com').fill(ownerEmail);
    await page.locator('input[type="password"]').fill('Password123');
    await page.getByRole('button', { name: 'Create Free Account' }).click();
    await expect(page).toHaveURL(/\/tree/, { timeout: 15_000 });
    await expect(page.getByText('Live DB')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: /\+ Add First Member/i })).toBeVisible({
      timeout: 15_000,
    });

    // 2. Session restoration after page reload
    await page.reload();
    await expect(page).toHaveURL(/\/tree/, { timeout: 15_000 });
    await expect(page.getByText('Live DB')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: /\+ Add First Member/i })).toBeVisible({
      timeout: 15_000,
    });

    // 3. Create a brand new Blank Family Tree via UI modal
    await page.getByRole('button', { name: '+ New Tree Structure' }).click();
    await page.getByPlaceholder('e.g. Sharma Family Heritage').fill('E2E Dynasty');
    await page.getByRole('button', { name: /Blank Tree/i }).click();
    await page.getByRole('button', { name: 'Create Tree in MongoDB' }).click();
    await expect(page.getByText('E2E Dynasty').first()).toBeVisible({ timeout: 15_000 });

    const idBadge = page.locator('button', { hasText: /^ID:\s*/ }).first();
    await expect(idBadge).toBeVisible({ timeout: 10_000 });
    const familyCode = (await idBadge.innerText()).replace(/^ID:\s*/i, '').trim();
    expect(familyCode.length).toBeGreaterThan(2);

    // 4. Add root member -> add partner (Couple Card) -> add child relationship
    await page.getByRole('button', { name: /\+ Add First Member/i }).click();
    await page.getByPlaceholder('e.g. Ramesh').fill('Rama');
    await page.getByPlaceholder('e.g. Varma').fill('Varma');
    await page.locator('button[type="submit"]', { hasText: 'Add Member' }).click();
    await expect(page.getByText('Rama Varma').first()).toBeVisible({ timeout: 15_000 });

    // Click Rama Varma to open ProfileDrawer and add Partner (fuses into CoupleCardNode)
    await page.getByText('Rama Varma').first().click();
    const addPartnerBtn = page.getByRole('button', { name: /\+ Partner/i });
    await expect(addPartnerBtn).toBeVisible({ timeout: 10_000 });
    await addPartnerBtn.click();
    await page.getByPlaceholder('e.g. Ramesh').fill('Sita');
    await page.getByPlaceholder('e.g. Varma').fill('Devi');
    await page.locator('button[type="submit"]', { hasText: 'Add Member' }).click();
    await expect(page.getByText('Sita Devi').first()).toBeVisible({ timeout: 15_000 });

    // Add Child to the couple (ProfileDrawer may stay open or re-open via clicking Rama Varma)
    const addChildBtn = page.getByRole('button', { name: /\+ Child/i });
    if (!(await addChildBtn.isVisible().catch(() => false))) {
      await page.getByText('Rama Varma').first().click();
    }
    await expect(addChildBtn).toBeVisible({ timeout: 10_000 });
    await addChildBtn.click();
    await page.getByPlaceholder('e.g. Ramesh').fill('Lava');
    await page.getByPlaceholder('e.g. Varma').fill('Varma');
    await page.locator('button[type="submit"]', { hasText: 'Add Member' }).click();
    await expect(page.getByText('Lava Varma').first()).toBeVisible({ timeout: 15_000 });

    // Close ProfileDrawer if still open before using Dock actions
    const drawerCloseBtn = page.getByRole('button', { name: 'Close profile drawer' });
    if (await drawerCloseBtn.isVisible().catch(() => false)) {
      await drawerCloseBtn.click();
      await expect(drawerCloseBtn).toBeHidden({ timeout: 5_000 });
    }

    // 5. Owner generates Invitation Link -> separate user context accepts Invitation
    await page.getByRole('button', { name: 'Invite Family' }).click();
    await page.getByPlaceholder('relative@example.com').fill(editorEmail);
    await page.getByRole('button', { name: 'Generate Invitation Link' }).click();
    const inviteLinkInput = page.locator('input[readonly][value*="/invite/"]');
    await expect(inviteLinkInput).toBeVisible({ timeout: 15_000 });
    const inviteUrl = await inviteLinkInput.inputValue();
    expect(inviteUrl).toContain('/invite/');

    const invitedContext = await browser.newContext();
    const invitedPage = await invitedContext.newPage();
    try {
      await invitedPage.goto('/signup');
      await invitedPage.getByPlaceholder('e.g. Anand Sharma').fill('E2E Invited');
      await invitedPage.getByPlaceholder('name@example.com').fill(editorEmail);
      await invitedPage.locator('input[type="password"]').fill('Password123');
      await invitedPage.getByRole('button', { name: 'Create Free Account' }).click();
      await expect(invitedPage).toHaveURL(/\/tree/, { timeout: 15_000 });
      await expect(invitedPage.getByText('Live DB')).toBeVisible({ timeout: 15_000 });

      await invitedPage.goto(inviteUrl);
      const acceptBtn = invitedPage.getByRole('button', { name: 'Accept & Open Family Tree' });
      await expect(acceptBtn).toBeVisible({ timeout: 15_000 });
      await acceptBtn.click();
      await expect(invitedPage).toHaveURL(/\/tree/, { timeout: 15_000 });
      await expect(invitedPage.getByText('Rama Varma').first()).toBeVisible({ timeout: 15_000 });
    } finally {
      await invitedContext.close();
    }

    // 6. Viewer joins via Family Code and receives strict read-only View-Only UI
    const viewerContext = await browser.newContext();
    const viewerPage = await viewerContext.newPage();
    try {
      await viewerPage.goto('/signup');
      await viewerPage.getByPlaceholder('e.g. Anand Sharma').fill('E2E Viewer');
      await viewerPage.getByPlaceholder('name@example.com').fill(viewerEmail);
      await viewerPage.locator('input[type="password"]').fill('Password123');
      await viewerPage.getByRole('button', { name: 'Create Free Account' }).click();
      await expect(viewerPage).toHaveURL(/\/tree/, { timeout: 15_000 });
      await expect(viewerPage.getByText('Live DB')).toBeVisible({ timeout: 15_000 });

      await viewerPage.getByRole('button', { name: 'Join with ID' }).click();
      await viewerPage.getByPlaceholder('e.g. SURYA-4829 or custom ID').fill(familyCode);
      await viewerPage.getByRole('button', { name: 'Access Tree' }).click();

      await expect(viewerPage.getByText('E2E Dynasty').first()).toBeVisible({ timeout: 15_000 });
      await expect(viewerPage.getByText('Rama Varma').first()).toBeVisible({ timeout: 15_000 });
      await expect(viewerPage.getByText('Living Individual').first()).toBeVisible({ timeout: 10_000 });
      await expect(viewerPage.getByText('View-Only').first()).toBeVisible({ timeout: 10_000 });
      await expect(viewerPage.getByRole('button', { name: 'Add Member' })).toHaveCount(0);
      await expect(viewerPage.getByRole('button', { name: 'Invite Family' })).toHaveCount(0);
    } finally {
      await viewerContext.close();
    }

    // 6b. Owner opens WhatsApp-style Family Chat, sends a message & closes cleanly
    await page.reload();
    await expect(page.getByText('Live DB')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Family Chat' }).click();
    const chatDialog = page.getByRole('dialog', { name: 'Family Messaging' });
    await expect(chatDialog).toBeVisible({ timeout: 10_000 });
    await chatDialog.locator('aside button', { hasText: /E2E Dynasty Chat|group chat/i }).first().click();
    const chatBox = page.getByPlaceholder('Message family (@ to tag, or drop a photo)...');
    await expect(chatBox).toBeVisible({ timeout: 10_000 });
    await chatBox.fill('Hello from E2E!');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('Hello from E2E!')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Close messenger' }).click();

    // 7. Owner Logout & Log Back In cleanly
    await page.reload();
    await expect(page.getByText('Live DB')).toBeVisible({ timeout: 15_000 });
    await page.locator('[title="E2E Owner"]').click();
    await page.getByRole('button', { name: 'Log Out' }).click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });

    await page.getByPlaceholder('name@example.com').fill(ownerEmail);
    await page.locator('input[type="password"]').fill('Password123');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/tree/, { timeout: 15_000 });
    await expect(page.getByText('Live DB')).toBeVisible({ timeout: 15_000 });
  });

  test('Mobile navigation, tree options menu & multi-viewport zero horizontal overflow', async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(90_000);
    const viewports = isMobile
      ? [{ width: 393, height: 851 }]
      : [
          { width: 390, height: 844 },
          { width: 768, height: 1024 },
          { width: 1024, height: 768 },
          { width: 1440, height: 900 },
        ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/login', '/signup']) {
        await page.goto(route);
        await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
        const hasHorizontalOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 2
        );
        expect(hasHorizontalOverflow).toBe(false);
      }
    }

    // Verify responsive mobile navigation and interactive drawer on public /demo tree
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/demo');
    await expect(page.getByRole('button', { name: 'Search' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Related' })).toBeVisible({ timeout: 10_000 });

    const mobileOptionsBtn = page.getByRole('button', { name: 'Tree options menu' });
    await expect(mobileOptionsBtn).toBeVisible({ timeout: 10_000 });
    await mobileOptionsBtn.click();
    await expect(page.getByRole('button', { name: 'Join with Family ID' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByRole('button', { name: '+ New Tree Structure' })).toBeVisible({
      timeout: 10_000,
    });
  });

  test('Landing page SEO H1, product walkthrough screenshots/video tabs, FAQ & feedback modal', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Tested once cleanly on Desktop Chrome.');
    await page.goto('/');
    const skipBtn = page.getByRole('button', { name: /Skip to Family Tree/i });
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }

    await expect(page.locator('h1')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('See F@milyTree in')).toBeVisible({ timeout: 10_000 });
    await page.getByRole('tab', { name: 'Varasa Finder', exact: true }).click();
    await expect(page.getByText('Mama / Menamama').first()).toBeVisible({ timeout: 10_000 });

    await page.getByRole('button', { name: 'Share Your Family Story or Feedback' }).click();
    await expect(page.getByRole('dialog', { name: /Share Family Story or Send Feedback/i })).toBeVisible({
      timeout: 10_000,
    });
  });
});
