import { formatarData } from "@/lib/formato";
import { obterPlanilha, type DefinicaoAba } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";

export const metadata = { title: "Diagnóstico · Casamento S&P" };
export const dynamic = "force-dynamic";

const ABA_CONEXAO: DefinicaoAba = { nome: "_conexao", colunas: ["id", "verificado_em", "email"] };

/**
 * Testa a conexão com a planilha: cria (se preciso) a aba "_conexao",
 * grava uma linha e lê de volta. Pode apagar a aba "_conexao" depois.
 */
export default async function PaginaDiagnostico() {
  const email = await exigirUsuario();
  const modo = process.env.PLANILHA_MODO === "memoria" ? "memória (planilha falsa)" : "Google Planilhas";

  let resultado: { ok: true; linhas: number; ultima: string } | { ok: false; erro: string };
  try {
    const planilha = obterPlanilha();
    const agora = new Date().toISOString();
    await planilha.adicionar(ABA_CONEXAO, { verificado_em: agora, email });
    const linhas = await planilha.listar(ABA_CONEXAO);
    resultado = { ok: true, linhas: linhas.length, ultima: agora };
  } catch (erro) {
    resultado = { ok: false, erro: erro instanceof Error ? erro.message : String(erro) };
  }

  return (
    <>
      <h1>Diagnóstico</h1>
      <div className="cartao">
        <p>
          Modo: <strong>{modo}</strong>
        </p>
        {resultado.ok ? (
          <p>
            ✅ Conexão com a planilha OK. Gravei e li a aba <code>_conexao</code> (
            {resultado.linhas} verificação(ões), a última em {formatarData(resultado.ultima)}).
          </p>
        ) : (
          <>
            <p>❌ Não consegui acessar a planilha:</p>
            <pre style={{ whiteSpace: "pre-wrap" }}>{resultado.erro}</pre>
          </>
        )}
      </div>
    </>
  );
}
