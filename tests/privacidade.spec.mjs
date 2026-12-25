import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Página de privacidade ligada ao formulário (#26).
test('o aviso do formulário leva à página de privacidade, e ela volta ao site', async ({ page }) => {
  await page.goto('/');
  await page.locator('.form-privacy a').click();
  await expect(page).toHaveURL(/\/privacidade\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidade no pedido de diagnóstico');
  await page.locator('.privacidade-voltar').click();
  await expect(page.locator('#contact-form')).toBeAttached();
});

test('a página cita todos os dados que o formulário pede', async ({ page }) => {
  await page.goto('/');
  // Um campo novo no formulário reprova aqui até entrar na página de privacidade.
  const campos = await page
    .locator('#contact-form :is(input, textarea, select):not(.honeypot)')
    .evaluateAll((lista) => lista.map((e) => e.name));
  expect(campos).toEqual(['name', 'email', 'phone', 'message']);
  await page.goto('/privacidade.html');
  const dados = page.locator('#dados + p');
  for (const dado of ['Nome completo', 'e-mail', 'telefone', 'condomínio']) await expect(dados).toContainText(dado);
  await expect(page.locator('#destinatario + p')).toContainText('Formspree');
  await expect(page.locator('#guarda + p')).toContainText('prazo de guarda');
  await expect(page.locator('#direitos + p')).toContainText('exclusão');
});

for (const largura of [1280, 320]) {
  test(`em ${largura} px a página de privacidade passa no axe e cabe na tela`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto('/privacidade.html');
    await page.addStyleTag({ content: 'html, body { overflow-x: visible !important; }' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => v.id)).toEqual([]);
  });
}
