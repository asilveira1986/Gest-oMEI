# Gestão MEI

Sistema de gestão para Microempreendedor Individual: **clientes, contas a receber,
contas a pagar, emissão de NFS-e, termômetro do limite do MEI e agenda fiscal**.

**Stack:** Next.js 15 (App Router, Server Actions) · Supabase (Postgres + Auth + RLS) ·
Railway (hospedagem) · GitHub Actions (CI/CD) · Focus NFe (emissão de NFS-e Nacional)

---

## 🚀 Subir tudo (primeira vez)

1. Instale as CLIs: `gh`, `supabase` (`npm i -g supabase`) e `railway` (`npm i -g @railway/cli`)
2. Crie um projeto no [Supabase](https://supabase.com/dashboard), região **São Paulo (sa-east-1)**
3. Rode `./scripts/setup.sh`: na primeira vez ele cria o `.env.setup`. Preencha e rode de novo.

O script:

| Passo | O que faz |
|---|---|
| 1 | `npm ci` + build de validação |
| 2 | `supabase link` + `supabase db push` (cria tabelas, RLS e funções) |
| 3 | Cria o repositório privado no GitHub e faz o push |
| 4 | Cria projeto/serviço no Railway, gera domínio, define variáveis e faz o 1º deploy |
| 5 | Cadastra secrets no GitHub para deploy automático |
| 6 | Mostra URLs e o que falta configurar no Supabase Auth |

Depois disso, **todo push na `main`** roda: migrations no Supabase → deploy no Railway.
PRs e outras branches rodam só o build (CI).

## 💻 Desenvolvimento local

```bash
cp .env.example .env.local     # preencha com as chaves do Supabase
npm install
npm run dev                    # http://localhost:3000
```

Banco local opcional (Docker): `supabase start`, depois use a URL/anon key que ele imprimir.

Nova migration: `supabase migration new nome_da_mudanca` → edite o SQL → `npm run db:push`
(ou só faça push na main que o GitHub Actions aplica).

## 🗂️ Estrutura

```
supabase/migrations/        schema, RLS, funções (criar_empresa, faturamento_mei, receitas_mensais)
src/middleware.ts           sessão + proteção de rotas
src/lib/supabase/server.ts  clientes Supabase (usuário e admin)
src/lib/empresa.ts          usuário + empresa ativa
src/lib/financeiro-actions  lançar, parcelar, recorrência, baixa, estorno
src/lib/nfse/focus.ts       adaptador de NFS-e (troque de provedor só aqui)
src/lib/mei.ts              agenda fiscal (DAS, relatório mensal, DASN-SIMEI)
src/app/(app)/              Painel, Clientes, Receber, Pagar, Notas
src/app/api/webhooks/nfse   retorno de status das notas
scripts/setup.sh            provisionamento GitHub + Supabase + Railway
.github/workflows/          CI e deploy
```

## 🧰 Serviços

`/servicos`: catálogo do que você vende (nome, descrição padrão, valor padrão, código de tributação nacional de 6 dígitos).
Em **orçamentos** e **notas** há o seletor "Serviço cadastrado", que preenche descrição, valor e código
(o código só entra se o campo estiver vazio). Os dados são **copiados** para o documento: editar, desativar ou
excluir um serviço nunca altera orçamentos e notas já criados. Desativar tira o serviço das listas sem apagá-lo.

## 📝 Orçamentos

`/orcamentos`: cria o orçamento (itens, quantidade, desconto, validade, condições) e acompanha
**rascunho → enviado → aprovado/recusado**. Em orçamento aprovado, **Converter em venda** gera as parcelas
em contas a receber (a soma bate com o total) e, se marcado, já deixa o rascunho da nota gov.br pronto.
A conversão é uma função do banco (`converter_orcamento`), numa única transação. O botão
**Imprimir / salvar PDF** usa o próprio navegador (o selo de status não sai no papel).

## 🗑️ Exclusão de cliente

- **Sem histórico:** qualquer membro exclui (com confirmação).
- **Com contas, notas ou orçamentos:** só o **dono** da empresa (conferido no banco, em `excluir_cliente_admin`),
  digitando `EXCLUIR`. Escolhe entre **manter o histórico** (registros ficam sem cliente) ou **apagar também**
  contas, orçamentos e notas em rascunho. Notas emitidas/canceladas nunca são apagadas, só desvinculadas.
  Atenção: apagar contas pagas reduz o faturamento que conta no limite do MEI.
- Alternativa que não perde nada: **Arquivar**.

## 🎨 Aparência

Tema **claro e escuro**: botão no menu lateral (e no canto da tela de login). A escolha fica salva no navegador;
sem escolha, vale a preferência do sistema. As cores são variáveis CSS em `src/app/globals.css`
(`:root` e `:root[data-theme='dark']`), então trocar a identidade visual é mexer só ali.
Menu agrupado (Visão geral · Vendas · Financeiro), com gaveta no celular. Ícones e logo em `src/lib/Icones.tsx`
(SVG próprio, sem dependência); favicon em `src/app/icon.svg`. A impressão do orçamento sempre sai em tema claro.

## 🔑 Contas e senhas

- **Esqueci minha senha:** `/esqueci-senha` envia o link; o link abre `/redefinir-senha` via `/auth/callback`.
  Para funcionar em produção, a **Site URL** e a **Redirect URL** (`<APP_URL>/auth/callback`)
  precisam estar cadastradas em Supabase > Authentication > URL Configuration.
- **Trocar senha logado:** `/conta` (exige a senha atual). Mínimo de 8 caracteres (`src/lib/senha.ts`).

## 🔐 Segurança

- Todas as tabelas têm **RLS**: um usuário só acessa empresas em que é membro (`membros`).
- Papéis previstos: `dono`, `contador`, `operador` (base para o acesso do contador).
- `SUPABASE_SERVICE_ROLE_KEY` é usada **só** no webhook (servidor). Nunca no navegador.

## 🧾 Emissão de NFS-e

Há duas formas, escolhidas por nota na tela **Notas fiscais**:

**1. gov.br (Emissor Nacional), sempre disponível, sem certificado e sem provedor.**
O gov.br não oferece emissão por API para sistemas de terceiros (a API nacional exige credenciamento e
certificado digital). Por isso o fluxo é assistido: **Preparar nota** (guarda cliente, serviço e valor e mostra
os dados para copiar) → emitir no [portal](https://www.nfse.gov.br/EmissorNacional) com o login gov.br →
**Registrar emissão** com a chave de acesso (50 dígitos), a data e, se quiser, o link do PDF.
O sistema confere se o CNPJ da chave é o da empresa, impede registrar a mesma nota duas vezes e vincula à conta a receber.
O cancelamento é feito no portal; aqui só se marca a nota como cancelada. Lógica em `src/lib/nfse/govbr.ts`.

**2. Automática (Focus NFe), opcional.**
1. Crie uma conta na Focus NFe e cadastre a empresa do MEI com o **certificado digital A1**.
2. Defina `FOCUS_NFE_TOKEN` e `FOCUS_NFE_AMBIENTE=homologacao` no Railway (sem o token, esta opção fica oculta).
3. Cadastre o webhook mostrado no final do `setup.sh`.
4. Na empresa, preencha CNPJ e **código IBGE do município**; na nota, o **código de tributação nacional** do serviço.
5. Teste em homologação e confira os campos do payload em `src/lib/nfse/focus.ts`
   com a documentação da Focus antes de trocar para `producao`.

## 📊 Limite do MEI

A tabela `limites_mei` traz os tetos da LC 238/2026 (R$ 81 mil em 2026, R$ 110 mil em 2027,
R$ 140 mil a partir de 2028). A função `faturamento_mei` calcula o limite proporcional
no ano de abertura do CNPJ e a faixa de tolerância de 20%.

## 🛣️ Próximos passos sugeridos

- Cobrança Pix/boleto (Asaas, Efí ou Mercado Pago) com baixa automática via webhook
- Lembretes de vencimento por WhatsApp (Baileys)
- Convite de contador (papel `contador`) e painel multi-empresa
- Exportar o relatório mensal de receitas em PDF
