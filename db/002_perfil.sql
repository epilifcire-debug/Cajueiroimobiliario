-- Perfil: apelido e foto. `foto` é a chave de um boneco ou o id de uma imagem enviada.
alter table usuarios add column apelido text check (char_length(apelido) between 2 and 16), add column foto text not null default 'caju';

create table fotos (
  usuario_id bigint primary key references usuarios(id) on delete cascade, -- uma por pessoa: enviar outra troca
  id         uuid not null unique,
  imagem     bytea not null check (octet_length(imagem) <= 60000),
  criado_em  timestamptz not null default now()
);

-- segredo do login criado pelo próprio app, quando SESSION_SECRET não vem do painel
create table segredos (nome text primary key, valor text not null);
