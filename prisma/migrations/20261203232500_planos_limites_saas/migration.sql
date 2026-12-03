-- Planos SaaS, limites de uso e controlo de módulos por centro (/plataforma)

CREATE TYPE "PlanoSaaS" AS ENUM ('ESSENCIAL', 'PROFISSIONAL', 'DIRECAO_IA', 'PERSONALIZADO');
CREATE TYPE "EstadoSubscricao" AS ENUM ('EXPERIMENTAL', 'ATIVA', 'VENCIDA', 'SUSPENSA');

ALTER TABLE "Tenant"
  ADD COLUMN "plano" "PlanoSaaS" NOT NULL DEFAULT 'DIRECAO_IA',
  ADD COLUMN "estadoSubscricao" "EstadoSubscricao" NOT NULL DEFAULT 'ATIVA',
  ADD COLUMN "valorMensalCentimos" BIGINT NOT NULL DEFAULT 11000000,
  ADD COLUMN "renovacaoEm" TIMESTAMP(3),
  ADD COLUMN "limiteFormandos" INTEGER,
  ADD COLUMN "limiteUtilizadores" INTEGER,
  ADD COLUMN "limiteTurmasAtivas" INTEGER,
  ADD COLUMN "moduloWhatsapp" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "moduloPortais" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "moduloCampanhas" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "moduloIa" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notasSubscricao" TEXT;
