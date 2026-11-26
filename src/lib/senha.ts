export const SENHA_MIN = 8;

/** Retorna a mensagem de erro, ou null se a nova senha é válida. */
export function validarNovaSenha(nova: string, confirmacao: string): string | null {
  if (nova.length < SENHA_MIN) return `A senha precisa ter pelo menos ${SENHA_MIN} caracteres.`;
  if (nova !== confirmacao) return 'A confirmação não é igual à nova senha.';
  return null;
}
