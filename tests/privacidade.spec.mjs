import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Página de privacidade ligada ao formulário (#26).
for (const largura of [1280, 375]) {
  test(`em ${largura} px, quem lê a página volta ao formulário com o texto que digitou`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto('/');
    await page.locator('#name').fill('Ana Souza');
    await page.locator('.form-privacy a').click();
    await expect(page).toHaveURL(/\/privacidade\.html$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacidade no pedido de diagnóstico');
    // No começo e no fim da página, que é longa no celular (R19 da UX).
    const voltar = page.getByRole('link', { name: 'Voltar para o formulário' });
    await expect(voltar).toHaveCount(2);
    await voltar.last().click();
    await expect(page.locator('#name')).toHaveValue('Ana Souza');
    await expect(page.locator('#contact-form')).toBeInViewport();
  });

  test(`em ${largura} px, quem abriu a página direto chega ao formulário pelo link`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 800 });
    await page.goto('/privacidade.html');
    await page.locator('.privacidade-voltar').first().click();
    await expect(page).toHaveURL(/\/index\.html#contato$/);
    await expect(page.locator('#contact-form')).toBeInViewport();
  });
}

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
  // O script.js carrega o contador em toda visita: enquanto carregar, a página tem de dizer.
  await expect(page.locator('#destinatario ~ p').nth(1)).toContainText(/GoatCounter.*IP/s);
  await expect(page.locator('#medicao + p')).toContainText('carrega o contador');
  await expect(page.locator('#guarda + p')).toContainText('prazo de guarda');
  // O prazo é decisão do responsável (#26): nenhum número entra aqui sem ela.
  await expect(page.locator('#guarda + p')).not.toContainText(/\d+\s*(dias?|m[eê]s|meses|anos?)/i);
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
