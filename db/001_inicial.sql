-- Schema `cajueiro`. Nunca editar depois de publicado: mudança nova vai em outro arquivo.
create table usuarios (
  id             bigint generated always as identity primary key,
  usuario        text not null check (usuario ~ '^[a-zA-Z0-9_.]{3,20}$'),
  email          text check (email = lower(email)),
  senha          text,                                   -- scrypt; nulo em conta criada pelo Google
  google_sub     text,
  admin          boolean not null default false,
  xp             integer not null default 0 check (xp >= 0),
  versao         integer not null default 1,             -- muda junto com a senha e derruba sessões antigas
  provisoria_ate timestamptz,                            -- senha provisória do Admin: vence e obriga a trocar
  criado_em      timestamptz not null default now()
);
create unique index usuarios_usuario_uq on usuarios (lower(usuario));
create unique index usuarios_email_uq on usuarios (lower(email)) where email is not null;
create unique index usuarios_google_uq on usuarios (google_sub) where google_sub is not null;

create table codigos_senha (
  id          bigint generated always as identity primary key,
  usuario_id  bigint not null references usuarios(id) on delete cascade,
  codigo_hash text not null,
  expira_em   timestamptz not null default now() + interval '10 minutes',
  tentativas  smallint not null default 0,
  usado       boolean not null default false,
  criado_em   timestamptz not null default now()
);
create index codigos_senha_usuario_idx on codigos_senha (usuario_id, criado_em desc);

create table partidas (
  id          uuid primary key,                          -- nasce com a sala: gravar duas vezes não dá XP duas vezes
  modo        text not null check (modo in ('rapido', 'completo')),
  dupla       boolean not null,
  rodada      smallint not null,
  terminou_em timestamptz not null default now()
);

create table participacoes (
  partida_id uuid not null references partidas(id) on delete cascade,
  lugar      smallint not null check (lugar between 1 and 4),
  usuario_id bigint references usuarios(id) on delete set null, -- nulo = robô
  boneco     text not null,
  venceu     boolean not null,
  xp         integer not null default 0,
  primary key (partida_id, lugar)
);
create index participacoes_usuario_idx on participacoes (usuario_id);

-- partida em andamento, para sobreviver a um reinício do servidor; apagada no fim
create table salas (
  codigo        text primary key,
  estado        jsonb not null,
  atualizada_em timestamptz not null default now()
);
