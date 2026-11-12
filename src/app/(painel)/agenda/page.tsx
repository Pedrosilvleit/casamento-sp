import { agendaConectada, obterAgenda, type EventoAgenda } from "@/lib/agenda";
import { hojeIso } from "@/lib/formato";
import { obterPlanilha } from "@/lib/planilha";
import { exigirUsuario } from "@/lib/sessao";
import { estadoMedicacao, lerMedicacao, listarDoses, listarMarcadores } from "@/modulos/agenda";
import { somarDias, somarMeses } from "@/modulos/casal-calculo";
import { TelaAgenda } from "./TelaAgenda";

export const metadata = { title: "Agenda · Casamento S&P" };

const MES = /^\d{4}-\d{2}$/;
const DIA = /^\d{4}-\d{2}-\d{2}$/;

export default async function PaginaAgenda({ searchParams }: { searchParams: Promise<{ mes?: string; dia?: string }> }) {
  const email = await exigirUsuario();
  const hoje = hojeIso();
  const busca = await searchParams;
  const dia = busca.dia && DIA.test(busca.dia) ? busca.dia : hoje;
  const mes = busca.mes && MES.test(busca.mes) ? busca.mes : dia.slice(0, 7);

  // O mês na tela (com as pontas das semanas) e, para "Próximos", 60 dias a partir de hoje.
  const inicioMes = `${mes}-01`;
  const fimMes = somarDias(`${somarMeses(mes, 1)}-01`, -1);
  const de = [somarDias(inicioMes, -7), hoje].sort()[0];
  const ate = [somarDias(fimMes, 7), somarDias(hoje, 60)].sort().at(-1)!;

  const planilha = obterPlanilha();
  let eventos: EventoAgenda[] = [];
  let erroAgenda = "";
  const [medicacao, doses, marcadores] = await Promise.all([lerMedicacao(planilha), listarDoses(planilha), listarMarcadores(planilha)]);
  try {
    eventos = await obterAgenda().listar(de, ate);
  } catch (erro) {
    erroAgenda = erro instanceof Error ? erro.message : "Não foi possível ler a agenda do Google.";
  }

  return (
    <>
      <header className="titulo-pagina">
        <div>
          <p className="sobretitulo">Sophia &amp; Pedro</p>
          <h1>Agenda do casal</h1>
          <p className="texto-suave">
            Os compromissos dos dois num lugar só, para não marcar duas coisas no mesmo dia. Aparece também no calendário do
            celular, e quem marcar avisa o outro.
          </p>
        </div>
      </header>
      {!agendaConectada() && (
        <p className="aviso-agenda" role="note">
          A agenda do Google ainda não está ligada neste ambiente: os eventos ficam só no app, temporariamente.
        </p>
      )}
      {erroAgenda && (
        <p className="erro" role="alert">
          {erroAgenda}
        </p>
      )}
      <TelaAgenda
        key={`${mes}:${dia}`}
        eventos={eventos}
        hoje={hoje}
        mes={mes}
        diaInicial={dia}
        email={email}
        medicacao={medicacao}
        estado={medicacao ? estadoMedicacao(medicacao, doses, hoje) : null}
        doses={doses.slice(0, 8)}
        marcadores={marcadores}
      />
    </>
  );
}
