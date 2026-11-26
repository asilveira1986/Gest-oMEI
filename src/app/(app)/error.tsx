'use client';

export default function Erro({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card pilha">
      <h2>Algo deu errado</h2>
      <p className="muted">{error.message}</p>
      <div><button onClick={reset}>Tentar de novo</button></div>
    </div>
  );
}
