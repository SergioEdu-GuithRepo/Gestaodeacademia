import { describe, expect, it } from "vitest";
import {
  PRESETS_PLANO,
  calcularMrrPlataforma,
  resumirSubscricao,
  verificarLimite,
  verificarModuloAtivo,
} from "@/lib/planos";

describe("planos SaaS — limites, módulos e MRR", () => {
  it("valida limites de quantidade e trata null como ilimitado", () => {
    expect(verificarLimite(99, 100, "formandos")).toEqual({ permitido: true });
    expect(verificarLimite(100, 100, "formandos")).toMatchObject({ permitido: false });
    expect(verificarLimite(9999, null, "formandos")).toEqual({ permitido: true });
  });

  it("valida controlo de módulos por plano", () => {
    const essencial = PRESETS_PLANO.ESSENCIAL;
    expect(verificarModuloAtivo(essencial, "whatsapp").permitido).toBe(false);
    expect(verificarModuloAtivo(essencial, "ia").permitido).toBe(false);

    const profissional = PRESETS_PLANO.PROFISSIONAL;
    expect(verificarModuloAtivo(profissional, "whatsapp").permitido).toBe(true);
    expect(verificarModuloAtivo(profissional, "campanhas").permitido).toBe(true);
    expect(verificarModuloAtivo(profissional, "ia").permitido).toBe(false);

    const direcao = PRESETS_PLANO.DIRECAO_IA;
    expect(verificarModuloAtivo(direcao, "ia").permitido).toBe(true);
  });

  it("deteta subscrições a vencer em breve, vencidas e suspensas", () => {
    const agora = new Date("2026-12-03T12:00:00Z");

    const em3Dias = resumirSubscricao(
      { estadoSubscricao: "ATIVA", renovacaoEm: new Date("2026-12-06T12:00:00Z") },
      agora,
    );
    expect(em3Dias.estadoEfetivo).toBe("ATIVA");
    expect(em3Dias.aVencerEmBreve).toBe(true);
    expect(em3Dias.diasRestantes).toBe(3);

    const vencida = resumirSubscricao(
      { estadoSubscricao: "ATIVA", renovacaoEm: new Date("2026-12-01T12:00:00Z") },
      agora,
    );
    expect(vencida.estadoEfetivo).toBe("VENCIDA");
    expect(vencida.vencida).toBe(true);

    const suspensa = resumirSubscricao(
      { estadoSubscricao: "SUSPENSA", renovacaoEm: new Date("2027-01-01T12:00:00Z") },
      agora,
    );
    expect(suspensa.bloqueada).toBe(true);
  });

  it("calcula MRR, ARR e contagem por plano corretamente", () => {
    const agora = new Date("2026-12-03T12:00:00Z");
    const r = calcularMrrPlataforma(
      [
        {
          plano: "PROFISSIONAL",
          estadoSubscricao: "ATIVA",
          valorMensalCentimos: 110_000_00n,
          renovacaoEm: new Date("2027-01-03T12:00:00Z"),
        },
        {
          plano: "DIRECAO_IA",
          estadoSubscricao: "ATIVA",
          valorMensalCentimos: 210_000_00n,
          renovacaoEm: new Date("2026-12-05T12:00:00Z"),
        },
        {
          plano: "ESSENCIAL",
          estadoSubscricao: "EXPERIMENTAL",
          valorMensalCentimos: 55_000_00n,
          renovacaoEm: new Date("2026-12-15T12:00:00Z"),
        },
        {
          plano: "ESSENCIAL",
          estadoSubscricao: "SUSPENSA",
          valorMensalCentimos: 55_000_00n,
          renovacaoEm: null,
        },
      ],
      agora,
    );

    expect(r.mrrCentimos).toBe(320_000_00n);
    expect(r.arrCentimos).toBe(3_840_000_00n);
    expect(r.centrosAtivos).toBe(2);
    expect(r.centrosExperimentais).toBe(1);
    expect(r.centrosSuspensos).toBe(1);
    expect(r.centrosVencidosOuAVencer).toBe(1);
    expect(r.porPlano.ESSENCIAL).toBe(2);
    expect(r.porPlano.PROFISSIONAL).toBe(1);
    expect(r.porPlano.DIRECAO_IA).toBe(1);
  });
});
