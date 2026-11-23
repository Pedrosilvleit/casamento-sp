import { describe, expect, it } from "vitest";
import { buscaDoLocal, CONVITE, linkGoogleMaps, linkMapaEmbutido, linkWaze } from "./convite-info";

describe("links do local", () => {
  it("procuram o nome do local com o endereço", () => {
    expect(buscaDoLocal()).toBe([CONVITE.local, ...CONVITE.endereco].join(", "));
    const busca = encodeURIComponent(buscaDoLocal()).replace(/%20/g, "+");
    expect(linkGoogleMaps()).toContain(`query=${busca}`);
    expect(linkWaze()).toContain(`q=${busca}`);
    expect(linkWaze()).toContain("navigate=yes");
    expect(linkMapaEmbutido()).toContain("output=embed");
  });
});
