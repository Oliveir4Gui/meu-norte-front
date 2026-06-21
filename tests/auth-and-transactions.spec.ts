import { expect, test } from "@playwright/test";

test.describe("Fluxo de Autenticação e Transações", () => {
  test("deve se registrar, fazer login, criar e excluir uma transação", async ({ page }) => {
    // 1. Acesso à página de login e redirecionamento de segurança
    await page.goto("/painel");
    await expect(page).toHaveURL(/.*login/);

    // 2. Navegar para criar conta
    await page.click("text=Criar conta");
    await expect(page).toHaveURL(/.*registro/);

    // 3. Preencher formulário de registro
    const uniqueEmail = `e2e.${Date.now()}@teste.com`;
    await page.fill('input[placeholder="Seu nome"]', "Usuario Teste");
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.fill('input[name="confirmarSenha"]', "senha1234");
    await page.click('button[type="submit"]');

    // 4. Deveria ser redirecionado para a tela de login
    await expect(page).toHaveURL(/.*login/);

    // 5. Fazer login
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.click('button[type="submit"]');

    // 6. Verificar se chegou no Painel
    await expect(page).toHaveURL(/.*painel/);
    await expect(page.locator("h1")).toContainText("Painel");

    // 7. Navegar para Transações
    await page.click('aside a[href="/transacoes"]');
    await expect(page).toHaveURL(/.*transacoes/);

    // 8. Criar transação (despesa)
    await page.click("text=Nova Transação");
    await page.fill('input[name="valor"]', "45.50");
    await page.selectOption('select[name="idCategoria"]', { label: "transport" });
    await page.fill('input[name="descricao"]', "Corrida de Uber E2E");
    await page.click('button:has-text("Salvar Transação")');

    // 9. Verificar se apareceu na tabela
    await expect(page.locator("text=Corrida de Uber E2E")).toBeVisible();

    // 10. Excluir a transação criada
    await page.click('button[aria-label="Excluir Corrida de Uber E2E"]');
    await page.click('button:has-text("Excluir")');

    // 11. Verificar se sumiu da tabela
    await expect(page.locator("text=Corrida de Uber E2E")).not.toBeVisible();
  });

  test("deve cadastrar um orçamento e alertar quando o gasto ultrapassar o limite", async ({ page }) => {
    // 1. Acesso à página de login e redirecionamento de segurança
    await page.goto("/painel");
    await expect(page).toHaveURL(/.*login/);

    // 2. Navegar para criar conta
    await page.click("text=Criar conta");
    await expect(page).toHaveURL(/.*registro/);

    // 3. Preencher formulário de registro
    const uniqueEmail = `e2e.budget.${Date.now()}@teste.com`;
    await page.fill('input[placeholder="Seu nome"]', "Usuario Orcamento");
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.fill('input[name="confirmarSenha"]', "senha1234");
    await page.click('button[type="submit"]');

    // 4. Deveria ser redirecionado para a tela de login
    await expect(page).toHaveURL(/.*login/);

    // 5. Fazer login
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.click('button[type="submit"]');

    // 6. Verificar se chegou no Painel
    await expect(page).toHaveURL(/.*painel/);
    await expect(page.locator("h1")).toContainText("Painel");

    // 7. Navegar para Orçamentos
    await page.click('aside a[href="/orcamentos"]');
    await expect(page).toHaveURL(/.*orcamentos/);

    // 8. Criar um novo orçamento de R$ 50 para 'transport'
    await page.click("text=Novo Orçamento");
    await page.selectOption('select[name="idCategoria"]', { label: "transport" });
    await page.fill('input[name="limite"]', "50.00");
    await page.click('button:has-text("Salvar Orçamento")');

    // 9. Navegar para Transações
    await page.click("text=Transações");
    await expect(page).toHaveURL(/.*transacoes/);

    // 10. Criar uma despesa de R$ 30 (dentro do limite)
    await page.click("text=Nova Transação");
    await page.fill('input[name="valor"]', "30.00");
    await page.selectOption('select[name="idCategoria"]', { label: "transport" });
    await page.fill('input[name="descricao"]', "Uber Barato");
    await page.click('button:has-text("Salvar Transação")');

    // 11. Garantir que não exibiu o alerta de estouro de orçamento
    await expect(page.locator("role=status")).not.toBeVisible();

    // 12. Criar outra despesa de R$ 30 (vai estourar o limite de R$ 50, pois 30 + 30 = 60)
    await page.click("text=Nova Transação");
    await page.fill('input[name="valor"]', "30.00");
    await page.selectOption('select[name="idCategoria"]', { label: "transport" });
    await page.fill('input[name="descricao"]', "Uber Caro");
    await page.click('button:has-text("Salvar Transação")');

    // 13. Validar se o alerta de estouro de orçamento foi exibido
    await expect(page.locator("role=status")).toBeVisible();
    await expect(page.locator("role=status")).toContainText("ultrapassar o orçamento");
  });

  test("deve exibir mensagens de erro ao submeter transação vazia ou inválida", async ({ page }) => {
    // 1. Acesso à página de login e redirecionamento de segurança
    await page.goto("/painel");
    await expect(page).toHaveURL(/.*login/);

    // 2. Criar e logar usuário único para este teste
    await page.click("text=Criar conta");
    const uniqueEmail = `e2e.validation.${Date.now()}@teste.com`;
    await page.fill('input[placeholder="Seu nome"]', "Usuario Validação");
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.fill('input[name="confirmarSenha"]', "senha1234");
    await page.click('button[type="submit"]');

    // 4. Deveria ser redirecionado para a tela de login
    await expect(page).toHaveURL(/.*login/);

    // 5. Fazer login
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*painel/);
    await expect(page.locator("h1")).toContainText("Painel");

    // 3. Navegar para Transações
    await page.click('aside a[href="/transacoes"]');
    await expect(page).toHaveURL(/.*transacoes/);

    // 4. Abrir modal e submeter vazio
    await page.click("text=Nova Transação");
    await page.click('button:has-text("Salvar Transação")');

    // 5. Validar se os erros do Zod/React Hook Form apareceram
    await expect(page.locator("text=Selecione uma categoria")).toBeVisible();
    await expect(page.locator("text=Informe uma descrição")).toBeVisible();

    // 6. Fechar modal clicando em Cancelar
    await page.click('button:has-text("Cancelar")');
  });

  test("deve filtrar transações por busca de descrição e tipo reativamente", async ({ page }) => {
    // 1. Acesso à página de login
    await page.goto("/painel");
    await expect(page).toHaveURL(/.*login/);

    // 2. Criar e logar usuário único para este teste
    await page.click("text=Criar conta");
    const uniqueEmail = `e2e.filters.${Date.now()}@teste.com`;
    await page.fill('input[placeholder="Seu nome"]', "Usuario Filtros");
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.fill('input[name="confirmarSenha"]', "senha1234");
    await page.click('button[type="submit"]');

    // 4. Deveria ser redirecionado para a tela de login
    await expect(page).toHaveURL(/.*login/);

    // 5. Fazer login
    await page.fill('input[type="email"]', uniqueEmail);
    await page.fill('input[name="senha"]', "senha1234");
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*painel/);
    await expect(page.locator("h1")).toContainText("Painel");

    // 3. Navegar para Transações
    await page.click('aside a[href="/transacoes"]');
    await expect(page).toHaveURL(/.*transacoes/);

    // 4. Cadastrar uma Despesa: "Lanche E2E"
    await page.click("text=Nova Transação");
    await page.fill('input[name="valor"]', "15.00");
    await page.selectOption('select[name="idCategoria"]', { label: "shopping" });
    await page.fill('input[name="descricao"]', "Lanche E2E");
    await page.click('button:has-text("Salvar Transação")');
    await expect(page.locator("text=Lanche E2E")).toBeVisible();

    // 5. Cadastrar uma Receita: "Freelance E2E"
    await page.click("text=Nova Transação");
    await page.click('button:has-text("Receita")');
    await page.fill('input[name="valor"]', "800.00");
    await page.selectOption('select[name="idCategoria"]', { label: "freelance" });
    await page.fill('input[name="descricao"]', "Freelance E2E");
    await page.click('button:has-text("Salvar Transação")');
    await expect(page.locator("text=Freelance E2E")).toBeVisible();

    // 6. Testar busca textual por "Lanche"
    await page.fill('input[aria-label="Buscar por descrição"]', "Lanche");
    await expect(page.locator("text=Lanche E2E")).toBeVisible();
    await expect(page.locator("text=Freelance E2E")).not.toBeVisible();

    // Limpar busca
    await page.fill('input[aria-label="Buscar por descrição"]', "");
    await expect(page.locator("text=Freelance E2E")).toBeVisible();

    // 7. Testar filtro por Tipo "Receita"
    await page.selectOption('select[aria-label="Filtrar por tipo"]', "RECEITA");
    await expect(page.locator("text=Freelance E2E")).toBeVisible();
    await expect(page.locator("text=Lanche E2E")).not.toBeVisible();

    // 8. Testar filtro por Tipo "Despesa"
    await page.selectOption('select[aria-label="Filtrar por tipo"]', "DESPESA");
    await expect(page.locator("text=Lanche E2E")).toBeVisible();
    await expect(page.locator("text=Freelance E2E")).not.toBeVisible();
  });
});
