# Materias Sweet Sensi

Essa pasta deixa a base editorial pronta para o site receber materias completas.

## Estrutura

- `index.html`: listagem das materias
- `post.html`: pagina de leitura completa
- `posts.js`: base local inicial para publicar sem depender de CMS
- `config.js`: ponto de configuracao para WordPress
- `app.js`: renderer da listagem e do post
- `styles.css`: visual editorial

## Como usar agora

1. Edite `posts.js`
2. Adicione uma nova entrada com `slug`, `title`, `excerpt`, `date`, `cover` e `content`
3. Compartilhe a URL no formato:

`/materias/post.html?slug=seu-slug-aqui`

## Como ligar no WordPress depois

O caminho ideal para voces e usar WordPress como CMS e manter o visual da Sweet Sensi como front-end.

### Opção recomendada

1. Subir um WordPress em `blog.seudominio.com` ou `seudominio.com/cms`
2. Publicar as materias por la
3. Preencher `wpEndpoint` em `config.js` com a URL base do WordPress

Exemplo:

```js
window.SWEET_SENSI_CONFIG = {
  wpEndpoint: "https://blog.seudominio.com"
};
```

Quando `wpEndpoint` estiver preenchido, a pasta `materias` passa a tentar carregar automaticamente os posts pela REST API do WordPress.

## Vantagem dessa arquitetura

- voces podem comecar a publicar agora
- nao precisam refazer o visual depois
- a home principal continua leve
- o editorial ganha URL propria para compartilhar no Instagram com "veja a materia completa no site"
