'use client';

export function ImprimirBotao({ children = 'Imprimir / salvar PDF' }: { children?: React.ReactNode }) {
  return <button type="button" className="secundario" onClick={() => window.print()}>{children}</button>;
}
