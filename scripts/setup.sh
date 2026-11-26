#!/usr/bin/env bash
# =====================================================================
# Gestão MEI - setup completo: GitHub + Supabase + Railway
#
# Pré-requisitos (uma vez):
#   - Node 20+, git, openssl
#   - GitHub CLI:   https://cli.github.com        (gh auth login)
#   - Supabase CLI: npm i -g supabase  | brew install supabase/tap/supabase
#   - Railway CLI:  npm i -g @railway/cli
#   - Projeto criado no Supabase (região São Paulo) e .env.setup preenchido
#
# Uso:  ./scripts/setup.sh
# =====================================================================
set -euo pipefail
cd "$(dirname "$0")/.."

verde() { printf "\033[32m%s\033[0m\n" "$*"; }
amarelo() { printf "\033[33m%s\033[0m\n" "$*"; }
erro() { printf "\033[31m❌ %s\033[0m\n" "$*" >&2; exit 1; }
passo() { printf "\n\033[1;34m▶ %s\033[0m\n" "$*"; }

precisa() { command -v "$1" >/dev/null 2>&1 || erro "Comando '$1' não encontrado. $2"; }
precisa git     "Instale o git."
precisa node    "Instale o Node 20+."
precisa npm     "Instale o Node 20+."
precisa openssl "Instale o openssl."
precisa gh       "Instale: https://cli.github.com"
precisa supabase "Instale: npm i -g supabase"
precisa railway  "Instale: npm i -g @railway/cli"

# ---------------------------------------------------------------------
# Variáveis
# ---------------------------------------------------------------------
if [ ! -f .env.setup ]; then
  cp .env.setup.example .env.setup
  amarelo "Criei o arquivo .env.setup. Preencha os valores e rode o script de novo."
  exit 1
fi
set -a; source .env.setup; set +a

for v in GITHUB_REPO SUPABASE_PROJECT_REF SUPABASE_DB_PASSWORD SUPABASE_ACCESS_TOKEN \
         NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY SUPABASE_SERVICE_ROLE_KEY; do
  [ -n "${!v:-}" ] || erro "Preencha $v no .env.setup"
done
RAILWAY_PROJECT_NAME="${RAILWAY_PROJECT_NAME:-gestao-mei}"
RAILWAY_SERVICE="${RAILWAY_SERVICE:-web}"
FOCUS_NFE_AMBIENTE="${FOCUS_NFE_AMBIENTE:-homologacao}"
WEBHOOK_SECRET="${WEBHOOK_SECRET:-$(openssl rand -hex 24)}"
export SUPABASE_ACCESS_TOKEN

# ---------------------------------------------------------------------
passo "1/6  Instalando dependências e validando o build"
# ---------------------------------------------------------------------
npm ci || npm install
NEXT_TELEMETRY_DISABLED=1 npm run build

# ---------------------------------------------------------------------
passo "2/6  Banco de dados no Supabase"
# ---------------------------------------------------------------------
supabase link --project-ref "$SUPABASE_PROJECT_REF" --password "$SUPABASE_DB_PASSWORD"
supabase db push --password "$SUPABASE_DB_PASSWORD"
verde "Migrations aplicadas."

# ---------------------------------------------------------------------
passo "3/6  Repositório no GitHub"
# ---------------------------------------------------------------------
gh auth status >/dev/null 2>&1 || gh auth login
if [ ! -d .git ]; then
  git init -b main
fi
git add -A
git commit -m "Gestão MEI: projeto inicial" >/dev/null 2>&1 || true
if git remote get-url origin >/dev/null 2>&1; then
  git push -u origin main
else
  gh repo create "$GITHUB_REPO" --private --source=. --remote=origin --push
fi
REPO_FULL="$(gh repo view --json nameWithOwner -q .nameWithOwner)"
verde "Repositório: https://github.com/$REPO_FULL"

# ---------------------------------------------------------------------
passo "4/6  Projeto e serviço no Railway"
# ---------------------------------------------------------------------
railway whoami >/dev/null 2>&1 || railway login
if ! railway status >/dev/null 2>&1; then
  railway init --name "$RAILWAY_PROJECT_NAME"
fi
railway add --service "$RAILWAY_SERVICE" >/dev/null 2>&1 || true   # ignora se já existir
railway service "$RAILWAY_SERVICE" >/dev/null 2>&1 || true

DOMINIO="$(railway domain --service "$RAILWAY_SERVICE" 2>/dev/null | grep -Eo '[a-z0-9.-]+\.up\.railway\.app' | head -1 || true)"
APP_URL="${DOMINIO:+https://$DOMINIO}"
APP_URL="${APP_URL:-http://localhost:3000}"

railway variables --service "$RAILWAY_SERVICE" --skip-deploys \
  --set "NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL" \
  --set "NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY" \
  --set "SUPABASE_SERVICE_ROLE_KEY=$SUPABASE_SERVICE_ROLE_KEY" \
  --set "APP_URL=$APP_URL" \
  --set "WEBHOOK_SECRET=$WEBHOOK_SECRET" \
  --set "FOCUS_NFE_TOKEN=${FOCUS_NFE_TOKEN:-}" \
  --set "FOCUS_NFE_AMBIENTE=$FOCUS_NFE_AMBIENTE" \
  --set "NODE_ENV=production" \
  --set "NEXT_TELEMETRY_DISABLED=1"
verde "Variáveis configuradas. URL: $APP_URL"

passo "     Primeiro deploy (pode levar alguns minutos)"
railway up --service "$RAILWAY_SERVICE" --detach

# ---------------------------------------------------------------------
passo "5/6  Secrets do GitHub Actions (deploy automático a cada push na main)"
# ---------------------------------------------------------------------
gh secret set SUPABASE_ACCESS_TOKEN --body "$SUPABASE_ACCESS_TOKEN"
gh secret set SUPABASE_DB_PASSWORD  --body "$SUPABASE_DB_PASSWORD"
gh secret set SUPABASE_PROJECT_REF  --body "$SUPABASE_PROJECT_REF"
gh variable set RAILWAY_SERVICE --body "$RAILWAY_SERVICE"

if [ -z "${RAILWAY_TOKEN:-}" ]; then
  amarelo "Crie um token de projeto no Railway: Project Settings > Tokens > Create (ambiente production)."
  read -r -s -p "Cole o RAILWAY_TOKEN aqui (Enter para pular): " RAILWAY_TOKEN; echo
fi
if [ -n "${RAILWAY_TOKEN:-}" ]; then
  gh secret set RAILWAY_TOKEN --body "$RAILWAY_TOKEN"
  verde "Deploy automático ativado."
else
  amarelo "Sem RAILWAY_TOKEN: o workflow de deploy vai falhar até você rodar: gh secret set RAILWAY_TOKEN"
fi

# ---------------------------------------------------------------------
passo "6/6  Pronto!"
# ---------------------------------------------------------------------
cat <<FIM

  App:          $APP_URL
  GitHub:       https://github.com/$REPO_FULL
  Supabase:     https://supabase.com/dashboard/project/$SUPABASE_PROJECT_REF

  Falta só no painel do Supabase (Authentication > URL Configuration):
    Site URL:       $APP_URL
    Redirect URLs:  $APP_URL/auth/callback

  Webhook de NFS-e para cadastrar na Focus NFe:
    $APP_URL/api/webhooks/nfse?secret=$WEBHOOK_SECRET

FIM
