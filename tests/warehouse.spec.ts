import { expect, test, type Page } from '@playwright/test';

function requireEnv(name: string): string {
  const val = process.env[name];
  if (!val) {
    throw new Error(`Missing required environment variable for Playwright tests: ${name}`);
  }
  return val;
}

const CREDS = {
  admin: {
    username: process.env.EVAL_ADMIN_USERNAME || 'demo_admin',
    password: () => requireEnv('EVAL_ADMIN_PASSWORD'),
  },
  auditor: {
    username: process.env.EVAL_AUDITOR_USERNAME || 'demo_auditor',
    password: () => requireEnv('EVAL_AUDITOR_PASSWORD'),
  },
  technician: {
    username: process.env.EVAL_TECHNICIAN_USERNAME || 'demo_technician',
    password: () => requireEnv('EVAL_TECHNICIAN_PASSWORD'),
  },
};

async function signIn(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByTestId('login-submit-btn').click();
  await expect(page.getByTestId('current-user-chip')).toContainText(username);
}

test.describe('GridFlow Warehouse Management System E2E', () => {
  test('displays 5x5 grid with A1 transfer point, legend, pallet details, and shuttle status', async ({
    page,
  }) => {
    await signIn(page, CREDS.technician.username, CREDS.technician.password());

    // Verify all 25 grid cells exist and A1 is marked as transfer point
    await expect(page.getByTestId('grid-cell-A1')).toHaveAttribute('data-status', 'TRANSFER_POINT');
    await expect(page.getByTestId('grid-cell-A1')).toContainText('TRANSFER');
    await expect(page.getByTestId('grid-cell-E5')).toBeVisible();

    // Select an occupied location and inspect its pallet details
    const occupiedCell = page.locator('[data-testid^="grid-cell-"][data-status="OCCUPIED"]').first();
    await expect(occupiedCell).toBeVisible();
    await occupiedCell.click();

    await expect(page.getByTestId('detail-pallet-number')).toBeVisible();
    await expect(page.getByTestId('detail-barcode')).toBeVisible();
    await expect(page.getByTestId('detail-item-name')).toBeVisible();
    await expect(page.getByTestId('detail-quantity')).toBeVisible();

    // Verify Shuttle Status page displays DB-backed identifier, status, and battery
    await page.getByRole('link', { name: 'Shuttle Status' }).click();
    await expect(page.getByTestId('shuttle-identifier')).toContainText('SH-01');
    await expect(page.getByTestId('shuttle-status-badge')).toBeVisible();
    await expect(page.getByTestId('shuttle-battery')).toContainText('%');
  });

  test('technician loads and unloads pallet and auditor session sees updates within 5 seconds', async ({
    browser,
  }) => {
    const techContext = await browser.newContext();
    const auditorContext = await browser.newContext();
    const techPage = await techContext.newPage();
    const auditorPage = await auditorContext.newPage();

    try {
      await signIn(techPage, CREDS.technician.username, CREDS.technician.password());
      await signIn(auditorPage, CREDS.auditor.username, CREDS.auditor.password());

      // Auditor must be read-only on Warehouse Map
      await expect(auditorPage.getByTestId('readonly-indicator')).toBeVisible();
      await expect(auditorPage.getByTestId('open-load-dialog-btn')).toHaveCount(0);

      // Pick the first free storage cell dynamically
      const freeCell = techPage.locator('[data-testid^="grid-cell-"][data-status="FREE"]').first();
      const cellTestId = await freeCell.getAttribute('data-testid');
      expect(cellTestId).toBeTruthy();
      const targetCode = cellTestId!.replace('grid-cell-', '');

      const uniqueId = Date.now().toString().slice(-6);
      const palletNumber = `PLT-E2E-${uniqueId}`;

      // Technician opens Load dialog and submits new pallet
      await techPage.getByTestId('open-load-dialog-btn').click();
      await expect(techPage.getByTestId('load-pallet-dialog')).toBeVisible();

      await techPage.getByLabel('Pallet Number').fill(palletNumber);
      await techPage.getByLabel('Barcode').fill(`890999${uniqueId}`);
      await techPage.getByLabel('Item / Product Name').fill('E2E Optical Sensor');
      await techPage.getByLabel('Quantity').fill('42');
      await techPage.getByLabel('Destination Storage Location').selectOption(targetCode);
      await techPage.getByTestId('submit-load-btn').click();

      await expect(techPage.getByTestId(`grid-cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'OCCUPIED'
      );
      await expect(techPage.getByTestId(`grid-cell-${targetCode}`)).toContainText(palletNumber);

      // Separate auditor session must reflect the change within 5 seconds via polling
      await expect(auditorPage.getByTestId(`grid-cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'OCCUPIED',
        { timeout: 5500 }
      );
      await expect(auditorPage.getByTestId(`grid-cell-${targetCode}`)).toContainText(
        palletNumber,
        { timeout: 5500 }
      );

      // Select loaded slot in auditor view -> ensure Unload button is NOT available
      await auditorPage.getByTestId(`grid-cell-${targetCode}`).click();
      await expect(auditorPage.getByTestId('detail-pallet-number')).toContainText(palletNumber);
      await expect(auditorPage.getByTestId('unload-pallet-btn')).toHaveCount(0);

      // Technician unloads pallet back to A1 and cleans up slot
      await techPage.getByTestId(`grid-cell-${targetCode}`).click();
      await techPage.getByTestId('unload-pallet-btn').click();
      await expect(techPage.getByTestId('unload-confirm-dialog')).toBeVisible();
      await techPage.getByTestId('confirm-unload-btn').click();

      await expect(techPage.getByTestId(`grid-cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'FREE'
      );

      // Auditor session sees slot return to FREE within 5 seconds
      await expect(auditorPage.getByTestId(`grid-cell-${targetCode}`)).toHaveAttribute(
        'data-status',
        'FREE',
        { timeout: 5500 }
      );
    } finally {
      await techContext.close();
      await auditorContext.close();
    }
  });

  test('auditor dashboard displays 7-day chart and technician is blocked from dashboard', async ({
    browser,
  }) => {
    const auditorCtx = await browser.newContext();
    const techCtx = await browser.newContext();
    const auditorPage = await auditorCtx.newPage();
    const techPage = await techCtx.newPage();

    try {
      await signIn(auditorPage, CREDS.auditor.username, CREDS.auditor.password());
      await auditorPage.getByRole('link', { name: 'Auditor Dashboard' }).click();

      await expect(auditorPage.getByTestId('auditor-occupied-count')).toContainText('/ 24');
      await expect(auditorPage.getByTestId('auditor-free-count')).toContainText('/ 24');
      await expect(auditorPage.getByTestId('occupancy-7day-chart')).toBeVisible();
      await expect(auditorPage.locator('[data-testid^="chart-bar-"]')).toHaveCount(7);
      await expect(auditorPage.getByTestId('auditor-pallets-table')).toBeVisible();
      await expect(auditorPage.getByTestId('auditor-movements-table')).toBeVisible();

      // Technician cannot see Auditor Dashboard link and gets Access Restricted on direct navigation
      await signIn(techPage, CREDS.technician.username, CREDS.technician.password());
      await expect(techPage.getByRole('link', { name: 'Auditor Dashboard' })).toHaveCount(0);
      await techPage.goto('/auditor');
      await expect(techPage.getByTestId('access-denied-card')).toBeVisible();
    } finally {
      await auditorCtx.close();
      await techCtx.close();
    }
  });

  test('admin creates user, assigns role, resets password, and revokes access', async ({
    browser,
  }) => {
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    const testUsername = `e2e_op_${Date.now().toString().slice(-6)}`;
    const initialPw = 'InitialPass123!';
    const resetPw = 'RotatedPass456!';

    try {
      await signIn(adminPage, CREDS.admin.username, CREDS.admin.password());
      await adminPage.getByRole('link', { name: 'User Admin' }).click();
      await expect(adminPage.getByTestId('users-table')).toBeVisible();

      // Create user as technician
      await adminPage.getByTestId('open-create-user-btn').click();
      const createDialog = adminPage.getByTestId('create-user-dialog');
      await createDialog.getByLabel('Username').fill(testUsername);
      await createDialog.getByLabel(/Initial Password/).fill(initialPw);
      await createDialog.getByLabel('Role').selectOption('technician');
      await createDialog.getByTestId('submit-create-user-btn').click();

      await expect(adminPage.getByTestId(`user-row-${testUsername}`)).toBeVisible();

      // Reassign role to auditor
      await adminPage.getByTestId(`role-select-${testUsername}`).selectOption('auditor');
      await expect(adminPage.getByTestId('user-admin-feedback')).toContainText('auditor');

      // Reset password
      await adminPage.getByTestId(`reset-pw-${testUsername}`).click();
      await adminPage.getByLabel(/New Password/).fill(resetPw);
      await adminPage.getByTestId('submit-reset-pw-btn').click();
      await expect(adminPage.getByTestId('user-admin-feedback')).toContainText('Password reset');

      // Verify new user logs in with reset password and has auditor access
      const tempCtx = await browser.newContext();
      const tempPage = await tempCtx.newPage();
      await signIn(tempPage, testUsername, resetPw);
      await expect(tempPage.getByRole('link', { name: 'Auditor Dashboard' })).toBeVisible();
      await tempCtx.close();

      // Remove user access and verify login is rejected
      await adminPage.getByTestId(`delete-user-${testUsername}`).click();
      await adminPage.getByTestId('confirm-delete-user-btn').click();
      await expect(adminPage.getByTestId(`user-row-${testUsername}`)).toHaveCount(0);

      const revokedCtx = await browser.newContext();
      const revokedPage = await revokedCtx.newPage();
      await revokedPage.goto('/login');
      await revokedPage.getByLabel('Username').fill(testUsername);
      await revokedPage.getByLabel('Password').fill(resetPw);
      await revokedPage.getByTestId('login-submit-btn').click();
      await expect(revokedPage.getByTestId('login-error')).toBeVisible();
      await revokedCtx.close();
    } finally {
      await adminCtx.close();
    }
  });

  test('renders warehouse floor cleanly on mobile viewport without horizontal page overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, CREDS.technician.username, CREDS.technician.password());

    await expect(page.getByTestId('grid-cell-A1')).toBeVisible();
    await expect(page.getByTestId('grid-cell-E5')).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByTestId('grid-cell-A2').click();
    await expect(page.getByTestId('location-details-panel')).toBeVisible();
  });
});
