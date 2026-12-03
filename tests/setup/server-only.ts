/**
 * Substituto do pacote `server-only` nos testes (alias em `vitest.config.mts`).
 *
 * O `server-only` só é inofensivo sob a condição `react-server`, que o Next
 * aplica no servidor; fora dela ele lança de propósito. O Vitest não resolve
 * essa condição, então um módulo só-servidor com `import "server-only"` não
 * poderia ser testado. Este arquivo vazio mantém a guarda valendo no build
 * (onde ela protege de verdade) sem impedir o teste do módulo.
 */
export {};
