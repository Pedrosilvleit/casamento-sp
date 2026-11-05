import { describe, expect, it } from "vitest";
import { emailAutorizado, lerEmailsAutorizados } from "./acesso";

const autorizados = lerEmailsAutorizados(" pedrosilv.leit@gmail.com, Somedeiros14@gmail.com ,");

describe("acesso ao painel", () => {
  it("lê a lista de e-mails da variável de ambiente", () => {
    expect(autorizados).toEqual(["pedrosilv.leit@gmail.com", "somedeiros14@gmail.com"]);
  });

  it("deixa entrar só os e-mails da lista, sem diferenciar maiúsculas", () => {
    expect(emailAutorizado("pedrosilv.leit@gmail.com", autorizados)).toBe(true);
    expect(emailAutorizado("SOMEDEIROS14@gmail.com", autorizados)).toBe(true);
    expect(emailAutorizado("outra.pessoa@gmail.com", autorizados)).toBe(false);
  });

  it("recusa quando não há e-mail ou a lista está vazia", () => {
    expect(emailAutorizado(undefined, autorizados)).toBe(false);
    expect(emailAutorizado("pedrosilv.leit@gmail.com", lerEmailsAutorizados(undefined))).toBe(false);
  });
});
