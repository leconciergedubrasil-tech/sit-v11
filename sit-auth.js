// sit-auth.js — SIT v11 · Módulo de acesso (projeto científico, sem níveis comerciais)
// Versão de pesquisa: não há planos, preços, limites de sessão nem bloqueios por tier.
// A API pública (AUTH.boot) é mantida como no-op para não quebrar as páginas que a chamam.
'use strict';
const AUTH = {
  boot() {
    // Intencionalmente vazio: sem gating por plano.
    return true;
  },
};
window.AUTH = AUTH;
