/**
 * O template é recriado a cada troca de página (o layout não): serve para animar a entrada
 * de cada tela. A animação fica no CSS (.pagina-entrada) e some com "reduzir movimento".
 */
export default function TemplatePainel({ children }: { children: React.ReactNode }) {
  return <div className="pagina-entrada">{children}</div>;
}
