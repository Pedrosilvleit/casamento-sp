/*
 * Peças do convite, tiradas das referências (referencia/site_casamento):
 * - Convite_Inicial: o papel com copos-de-leite em relevo (public/convite/papel.webp: bordas recortadas, ampliada 2× com Lanczos e nitidez leve, e ao lado a mesma foto espelhada, para repetir sem emenda em tela larga);
 * - Selo: cera dourada com dois copos-de-leite (public/convite/selo.png, recortado sem fundo);
 * - Logo Casamento: o P&S (public/convite/logo-ps.png, usado como máscara).
 */

export const PAPEL = "/convite/papel.webp";
export const SELO = "/convite/selo.png";

/** O papel da referência Convite_Inicial: a foto inteira pela altura da tela, repetida espelhada nos lados. */
export function Papel({ className = "" }: { className?: string }) {
  return <div className={`papel ${className}`} aria-hidden="true" />;
}

/** O logo P&S pintado com a cor do CSS (`--logo-cor`). */
export function LogoPS({ className = "" }: { className?: string }) {
  return <span className={`logo-ps ${className}`} role="img" aria-label="Pedro e Sophia" />;
}

/**
 * Texto em caligrafia (Pinyon Script) com o "S" maiúsculo legível: na Pinyon ele parece um "L",
 * então só essa letra vem da Great Vibes (classe .s-legivel).
 */
export function Caligrafia({ texto }: { texto: string }) {
  const partes = texto.split("S");
  return (
    <>
      {partes.map((parte, i) => (
        <span key={i}>
          {i > 0 && <span className="s-legivel">S</span>}
          {parte}
        </span>
      ))}
    </>
  );
}

/**
 * Título com as letras de circunflexo (ê, â, ô) na EB Garamond (classe .acento-legivel): na Cormorant,
 * o acento desses títulos grandes fica alto e parece solto da letra ("Você vem?").
 */
export function Titulo({ texto }: { texto: string }) {
  const partes = texto.split(/([êâôÊÂÔ])/);
  return (
    <>
      {partes.map((parte, i) =>
        /^[êâôÊÂÔ]$/.test(parte) ? (
          <span key={i} className="acento-legivel">
            {parte}
          </span>
        ) : (
          parte
        ),
      )}
    </>
  );
}
