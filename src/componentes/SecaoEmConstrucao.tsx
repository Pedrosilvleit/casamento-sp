/** Placeholder das seções que ainda serão construídas nos próximos tickets. */
export function SecaoEmConstrucao({ titulo, descricao }: { titulo: string; descricao: string }) {
  return (
    <>
      <h1>{titulo}</h1>
      <div className="cartao">
        <p className="texto-suave">{descricao}</p>
        <p className="texto-suave">Em construção.</p>
      </div>
    </>
  );
}
