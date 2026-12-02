# Doe Mais

Plataforma de doações construída com Next.js e TypeScript.

## Arquitetura de persistência

A aplicação usa arquitetura de portas e adapters. Os componentes dependem de interfaces, não do Supabase.

- `types/domain.ts`: entidades independentes de banco.
- `lib/repositories/contracts.ts`: interfaces dos repositórios.
- `lib/repositories/adapters/`: implementações concretas.
- `lib/services/`: regras de negócio.
- `lib/repositories/index.ts`: seleção da implementação ativa.

### Usar dados provisórios

```text
PERSISTENCE_PROVIDER=memory
```

### Usar Supabase

Preencha as variáveis do `.env.local` e selecione:

```text
PERSISTENCE_PROVIDER=supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

As migrations estão em `supabase/migrations/`.

### Trocar o banco

1. Crie um adapter em `lib/repositories/adapters/`.
2. Implemente `CampaignRepository`, `ArticleRepository`, `DonationRepository` e `ProfileRepository`.
3. Registre o adapter em `lib/repositories/index.ts`.
4. Defina um novo valor para `PERSISTENCE_PROVIDER`.

Essa mudança não exige alterar componentes ou páginas.
