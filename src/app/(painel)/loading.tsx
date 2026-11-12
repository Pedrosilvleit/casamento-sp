/** Enquanto a tela busca os dados na planilha: um esqueleto no formato da página. */
export default function Carregando() {
  return (
    <div className="esqueleto" aria-busy="true" aria-label="Carregando">
      <div className="esqueleto-linha esqueleto-sobretitulo" />
      <div className="esqueleto-linha esqueleto-titulo" />
      <div className="esqueleto-grade">
        <div className="esqueleto-cartao esqueleto-largo" />
        <div className="esqueleto-cartao" />
        <div className="esqueleto-cartao" />
        <div className="esqueleto-cartao" />
        <div className="esqueleto-cartao" />
      </div>
    </div>
  );
}
