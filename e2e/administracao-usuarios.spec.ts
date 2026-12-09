import { expect, test, type Page } from "@playwright/test";

/**
 * Teste de gestao de usuarios da administracao.
 *
 * A direcao edita uma conta (renomeia e troca o papel) e, no fim, restaura os
 * valores originais — assim o banco local de desenvolvimento nao fica sujo.
 */

const EMAIL = "direcao@apae.pr";
const SENHA = "vinculo@2026";
const ALVO_EMAIL = "secretaria@apae.pr";
const PAPEL_TESTE = "doador";

/** Localiza a linha da tabela de usuarios pelo e-mail. */
function linhaDoAlvo(page: Page) {
  return page.getByRole("row", { name: new RegExp(ALVO_EMAIL.replace(".", "\\.")) });
}

/** Devolve os dados originais de um usuario, restaurando-os se preciso. */
async function restaurar(page: Page, nome: string, papel: string): Promise<void> {
  try {
    await linhaDoAlvo(page).getByRole("button", { name: "Editar" }).click();
    await page.getByLabel("Nome completo").fill(nome);
    await page.getByLabel("Papel").selectOption(papel);
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(linhaDoAlvo(page)).toContainText(nome);
  } catch {
    // A restauracao e uma garantia: nunca deve esconder o erro do teste.
  }
}

test.describe("Gestao de usuarios", () => {
  test("edita um usuario e restaura os valores originais", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill(EMAIL);
    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/painel/, { timeout: 20_000 });

    await page.goto("/configuracoes", { waitUntil: "domcontentloaded" });
    await expect(linhaDoAlvo(page)).toBeVisible();

    // Abre a edicao e guarda os valores originais.
    await linhaDoAlvo(page).getByRole("button", { name: "Editar" }).click();
    const campoNome = page.getByLabel("Nome completo");
    const campoPapel = page.getByLabel("Papel");
    await expect(campoNome).toBeVisible();
    const nomeOriginal = await campoNome.inputValue();
    const papelOriginal = await campoPapel.inputValue();
    const nomeEditado = `${nomeOriginal} (Teste E2E)`;

    let restaurado = false;
    try {
      // Renomeia e troca o papel da conta.
      await campoNome.fill(nomeEditado);
      await campoPapel.selectOption(PAPEL_TESTE);
      await page.getByRole("button", { name: "Salvar alterações" }).click();

      await expect(linhaDoAlvo(page)).toContainText(nomeEditado);
      await expect(linhaDoAlvo(page)).toContainText("Doador");
      // A mudanca fica registrada na trilha de auditoria (entrada mais recente).
      const registroAuditoria = page.getByRole("cell", { name: /renomeou/ }).first();
      await expect(registroAuditoria).toBeVisible();
      await expect(registroAuditoria).toContainText("alterou o papel");

      // Recarrega a pagina para limpar os avisos (toasts) antes do proximo clique.
      await page.reload();
      await linhaDoAlvo(page).getByRole("button", { name: "Editar" }).click();
      await page.getByLabel("Nome completo").fill(nomeOriginal);
      await page.getByLabel("Papel").selectOption(papelOriginal);
      await page.getByRole("button", { name: "Salvar alterações" }).click();

      await expect(linhaDoAlvo(page)).toContainText(nomeOriginal);
      await expect(linhaDoAlvo(page)).not.toContainText(nomeEditado);
      restaurado = true;
    } finally {
      // Garante que o banco local volte ao estado original, mesmo se a
      // verificacao falhar no meio do caminho.
      if (!restaurado) await restaurar(page, nomeOriginal, papelOriginal);
    }
  });
});
