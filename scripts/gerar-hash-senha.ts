/**
 * Gera o hash da senha do usuario inicial para o ambiente da hospedagem.
 *
 * A senha e lida da entrada padrao (stdin) SEM ECO — ela nao fica no
 * historico do terminal nem na linha de comando:
 *
 *   echo "minha-senha-forte" | pnpm gen:hash
 *
 * Executado em um terminal, `pnpm gen:hash` tambem funciona: os caracteres
 * digitados sao mascarados com `*`.
 *
 * A senha nunca e gravada em lugar nenhum: o script so devolve o hash
 * (`scrypt$<salt>$<hash>`) e a linha pronta para colar no painel da
 * hospedagem.
 */
import { gerarHashSenha } from "../src/lib/auth/senha";

/* -------------------------------------------------------------------------- */
/* Leitura da senha                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Le a senha do stdin sem eco.
 *
 * - Em um terminal: desliga o eco, coleta tecla por tecla e mostra `*`.
 * - Em um pipe (`echo ... | pnpm gen:hash`): le o conteudo inteiro e
 *   descarta a quebra de linha final acrescentada pelo `echo`.
 */
function lerSenha(): Promise<string> {
  const entrada = process.stdin;

  if (entrada.isTTY && typeof entrada.setRawMode === "function") {
    return new Promise((resolve) => {
      let senha = "";
      let encerrado = false;

      const finalizar = (valor: string) => {
        if (encerrado) return;
        encerrado = true;
        entrada.setRawMode(false);
        entrada.removeListener("data", aoReceber);
        entrada.pause();
        process.stdout.write("\n");
        resolve(valor);
      };

      const aoReceber = (pedaco: string) => {
        for (const caractere of pedaco) {
          if (caractere === "\r" || caractere === "\n") {
            finalizar(senha);
            return;
          }
          if (caractere === "\u0003") {
            // Ctrl+C: cancela sem gerar nada.
            process.stdout.write("\n");
            process.exit(130);
          }
          if (caractere === "\u007f" || caractere === "\b") {
            senha = senha.slice(0, -1);
            process.stdout.write("\b \b");
            continue;
          }
          if (caractere >= " ") {
            senha += caractere;
            process.stdout.write("*");
          }
        }
      };

      entrada.setRawMode(true);
      entrada.setEncoding("utf8");
      entrada.on("data", aoReceber);
      process.stdout.write("Senha: ");
      entrada.resume();
    });
  }

  return new Promise((resolve) => {
    let bruto = "";
    entrada.setEncoding("utf8");
    entrada.on("data", (pedaco: string) => {
      bruto += pedaco;
    });
    entrada.on("end", () => {
      // O PowerShell prefixa o pipe com um BOM UTF-8: ele e um artefato do
      // shell, nao faz parte da senha. A quebra de linha final vem do `echo`.
      resolve(bruto.replace(/^\uFEFF/, "").replace(/\r?\n$/, ""));
    });
    entrada.resume();
  });
}

/* -------------------------------------------------------------------------- */
/* Execucao                                                                    */
/* -------------------------------------------------------------------------- */

async function principal(): Promise<void> {
  const senha = await lerSenha();

  if (!senha) {
    console.error("Nenhuma senha recebida.");
    console.error("");
    console.error("Uso: echo \"minha-senha-forte\" | pnpm gen:hash");
    console.error("Ou execute `pnpm gen:hash` e digite a senha (a digitacao fica oculta).");
    process.exit(1);
  }

  const hash = gerarHashSenha(senha);

  console.log("");
  console.log("Hash gerado:");
  console.log(hash);
  console.log("");
  console.log("Linha pronta para colar no ambiente da hospedagem:");
  console.log(`VINCULO_ADMIN_SENHA_HASH=${hash}`);
  console.log("");
  console.log("Esta e a opcao mais segura: o ambiente guarda apenas o hash.");
  console.log("O painel da hospedagem mostra o valor da variavel, mas esse valor e um hash —");
  console.log("um vazamento nao da acesso ao sistema, porque a senha em texto puro nunca");
  console.log("fica guardada no ambiente.");
  console.log("");
  console.log("O hash so vale enquanto o banco estiver vazio: para trocar a senha de uma");
  console.log("conta que ja existe, use a area 'Minha conta'.");
}

principal();
