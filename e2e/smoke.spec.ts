import { expect, test } from "@playwright/test";

/**
 * Teste de fumaca do sistema Vínculo.
 *
 * Percorre o fluxo principal: autenticar, abrir cada modulo, conferir que a
 * pagina renderiza sem erro de servidor e validar as rotas inacessiveis a
 * visitantes sem sessao.
 */

const EMAIL = "direcao@apae.pr";
const SENHA = "vinculo@2026";

const ROTAS_AUTENTICADAS = [
  "/painel",
  "/atendidos",
  "/atendimentos",
  "/documentos",
  "/doacoes",
  "/despesas",
  "/estoque",
  "/agenda",
  "/comunicacao",
  "/indicadores",
  "/configuracoes",
];

test.describe("Fluxo principal", () => {
  test("rotas protegidas redirecionam visitantes para o login", async ({ page }) => {
    for (const rota of ROTAS_AUTENTICADAS) {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
    }
  });

  test("autentica e abre todos os modulos", async ({ page }) => {
    let rotaAtual = "/login";
    const erros: string[] = [];
    page.on("pageerror", (erro) => erros.push(`${rotaAtual}: ${erro.message}`));
    page.on("console", (mensagem) => {
      if (mensagem.type() === "error") erros.push(`${rotaAtual}: ${mensagem.text()}`);
    });

    await page.goto("/login");
    await page.getByLabel("E-mail").fill(EMAIL);
    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/painel/, { timeout: 20_000 });

    for (const rota of ROTAS_AUTENTICADAS) {
      rotaAtual = rota;
      const resposta = await page.goto(rota, { waitUntil: "domcontentloaded" });
      expect(resposta?.status(), `rota ${rota}`).toBe(200);
      await expect(page.getByRole("main")).toBeVisible();
      // Nenhum erro de servidor deve aparecer na tela.
      await expect(page.locator("body")).not.toContainText("Runtime Error");
      await expect(page.locator("body")).not.toContainText("Application error");
    }

    expect(erros, "erros de console durante a navegacao").toEqual([]);
  });

  test("papel restrito nao acessa as listas administrativas", async ({ page }) => {
    // Conta de doador: nao pode ver a lista de atendidos (dados de terceiros).
    await page.goto("/login");
    await page.getByLabel("E-mail").fill("doador@apae.pr");
    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/painel/, { timeout: 20_000 });

    await page.goto("/atendidos", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Acesso não autorizado")).toBeVisible();
    // A tabela de.atendidos nao pode ser renderizada para esse papel.
    await expect(page.locator("table")).toHaveCount(0);
  });

  test("link de salto e navegacao por teclado funcionam", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill(EMAIL);
    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/painel/);

    // Carregamento limpo: o ponto de foco inicial volta ao inicio do documento.
    await page.goto("/painel");
    await page.keyboard.press("Tab");

    const foco = await page.evaluate(() => ({
      classe: document.activeElement?.className ?? "",
      texto: document.activeElement?.textContent?.trim() ?? "",
      visivel: document.activeElement?.getBoundingClientRect().left ?? -1,
    }));
    expect(foco.classe).toContain("skip-link");
    expect(foco.texto).toBe("Pular para o conteúdo principal");
    // O link de salto deve ficar visível ao receber foco (WCAG 2.4.1).
    expect(foco.visivel).toBeGreaterThanOrEqual(0);

    // O destino do link precisa existir na pagina.
    await expect(page.locator("#conteudo-principal")).toHaveCount(1);
  });
});
