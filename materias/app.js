const editorialConfig = window.SWEET_SENSI_CONFIG || {};
const localPosts = window.SWEET_SENSI_POSTS || [];

function formatDate(dateString) {
  if (!dateString) return "";

  const date = new Date(`${dateString}T12:00:00`);

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(date);
}

function articleUrl(slug) {
  return `./post.html?slug=${encodeURIComponent(slug)}`;
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripHtml(html) {
  const temp = document.createElement("div");
  temp.innerHTML = html || "";
  return temp.textContent || temp.innerText || "";
}

function trimText(text, maxLength = 200) {
  const clean = String(text || "").trim().replace(/\s+/g, " ");

  if (clean.length <= maxLength) return clean;

  return `${clean.slice(0, maxLength).trim()}...`;
}

function estimateReadTime(post) {
  const localContent = Array.isArray(post.content)
    ? post.content
        .map((block) => {
          if (typeof block === "string") return block;
          if (Array.isArray(block?.items)) return block.items.join(" ");
          return block?.text || "";
        })
        .join(" ")
    : "";

  const baseText = [post.title, post.excerpt, localContent, stripHtml(post.htmlContent)].join(" ");
  const wordCount = baseText.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(3, Math.ceil(wordCount / 190));
  return `${minutes} min de leitura`;
}

function normalizePost(post) {
  return {
    slug: post.slug || "",
    title: post.title || "Sem título",
    category: post.category || "Matérias",
    date: post.date || "",
    cover: post.cover || "../assets/hero-capa.png",
    coverAlt: post.coverAlt || `Capa da matéria ${post.title || "Sweet Sensi"}`,
    excerpt: trimText(post.excerpt || "", 220),
    highlight: trimText(post.highlight || post.excerpt || "", 150),
    author: post.author || "Redação Sweet Sensi",
    readTime: post.readTime || estimateReadTime(post),
    ctaLabel: post.ctaLabel || "Instagram da Revista",
    ctaUrl: post.ctaUrl || "https://instagram.com/revistasweetsensi",
    content: Array.isArray(post.content) ? post.content : [],
    htmlContent: post.htmlContent || ""
  };
}

function resolveWpCategory(post) {
  const termGroups = post._embedded?.["wp:term"] || [];
  const terms = termGroups.flat();
  const category = terms.find((term) => term.taxonomy === "category");
  return category?.name || "Matérias";
}

function mapWpPost(post) {
  return normalizePost({
    slug: post.slug,
    title: post.title?.rendered || "Sem título",
    category: resolveWpCategory(post),
    date: post.date?.slice(0, 10) || "",
    cover: post._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "../assets/hero-capa.png",
    coverAlt: stripHtml(post.title?.rendered || "Capa da matéria"),
    excerpt: trimText(stripHtml(post.excerpt?.rendered || ""), 220),
    highlight: trimText(stripHtml(post.excerpt?.rendered || ""), 150),
    htmlContent: post.content?.rendered || "",
    author: post._embedded?.author?.[0]?.name || "Redação Sweet Sensi"
  });
}

async function loadPosts() {
  const endpoint = (editorialConfig.wpEndpoint || "").trim().replace(/\/$/, "");

  if (!endpoint) {
    return [...localPosts]
      .map(normalizePost)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }

  try {
    const response = await fetch(`${endpoint}/wp-json/wp/v2/posts?_embed&per_page=12`);

    if (!response.ok) {
      throw new Error("Falha ao carregar posts do WordPress");
    }

    const posts = await response.json();

    return posts
      .map(mapWpPost)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  } catch (error) {
    console.error(error);

    return [...localPosts]
      .map(normalizePost)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }
}

function renderEmptyState(message) {
  return `
    <div class="editorial-empty">
      <h3 class="empty-title">Nada publicado ainda</h3>
      <p class="empty-copy">${escapeHtml(message)}</p>
    </div>
  `;
}

function renderFeatured(post) {
  const container = document.getElementById("featuredMateria");
  if (!container) return;

  if (!post) {
    container.innerHTML = renderEmptyState("Assim que as primeiras matérias entrarem no ar, o destaque principal aparece aqui.");
    return;
  }

  container.innerHTML = `
    <a class="featured-card" href="${articleUrl(post.slug)}">
      <div class="featured-media">
        <img src="${post.cover}" alt="${escapeHtml(post.coverAlt)}" />
      </div>
      <div class="featured-body">
        <div class="meta-row">
          <span class="meta-pill">${escapeHtml(post.category)}</span>
          <span class="meta-pill">${escapeHtml(formatDate(post.date))}</span>
          <span class="meta-pill">${escapeHtml(post.readTime)}</span>
        </div>
        <h2 class="featured-title">${escapeHtml(post.title)}</h2>
        <p class="featured-excerpt">${escapeHtml(post.excerpt)}</p>
        <span class="featured-link">Ler matéria completa</span>
      </div>
    </a>
  `;
}

function renderHighlights(posts) {
  const container = document.getElementById("editorialHighlights");
  if (!container) return;

  if (!posts.length) {
    container.innerHTML = renderEmptyState("Os destaques editoriais vão aparecer aqui assim que a revista ganhar mais publicações.");
    return;
  }

  container.innerHTML = posts
    .slice(0, 3)
    .map((post) => `
      <a class="highlight-card" href="${articleUrl(post.slug)}">
        <div class="highlight-meta">${escapeHtml(post.category)} &middot; ${escapeHtml(post.readTime)}</div>
        <h3 class="highlight-title">${escapeHtml(post.title)}</h3>
        <p class="highlight-copy">${escapeHtml(post.highlight)}</p>
      </a>
    `)
    .join("");
}

function renderList(posts) {
  const grid = document.getElementById("materiasGrid");
  if (!grid) return;

  if (!posts.length) {
    grid.innerHTML = renderEmptyState("Nenhuma matéria disponível no momento.");
    return;
  }

  grid.innerHTML = posts
    .map((post) => `
      <a class="materia-card" href="${articleUrl(post.slug)}">
        <div class="materia-card-media">
          <img src="${post.cover}" alt="${escapeHtml(post.coverAlt)}" />
        </div>
        <div class="materia-card-body">
          <div class="card-meta">
            <span>${escapeHtml(post.category)}</span>
            <span>&middot;</span>
            <span>${escapeHtml(formatDate(post.date))}</span>
          </div>
          <h3 class="card-title">${escapeHtml(post.title)}</h3>
          <p class="card-excerpt">${escapeHtml(post.excerpt)}</p>
          <span class="card-cta">Abrir matéria</span>
        </div>
      </a>
    `)
    .join("");
}

function renderLocalBody(post) {
  return (post.content || [])
    .map((block) => {
      if (typeof block === "string") {
        return `<p>${escapeHtml(block)}</p>`;
      }

      if (block.type === "heading") {
        return `<h2>${escapeHtml(block.text)}</h2>`;
      }

      if (block.type === "quote") {
        return `
          <blockquote>
            ${escapeHtml(block.text)}
            ${block.attribution ? `<span class="quote-attribution">${escapeHtml(block.attribution)}</span>` : ""}
          </blockquote>
        `;
      }

      if (block.type === "list") {
        const items = (block.items || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
        return `<ul>${items}</ul>`;
      }

      return `<p>${escapeHtml(block.text || "")}</p>`;
    })
    .join("");
}

function renderRelatedPosts(posts, currentSlug) {
  const relatedPosts = posts.filter((item) => item.slug !== currentSlug).slice(0, 3);

  if (!relatedPosts.length) return "";

  return `
    <section class="related-section">
      <div>
        <p class="section-kicker">Leia também</p>
        <h2 class="related-title">Mais da revista</h2>
      </div>
      <div class="related-grid">
        ${relatedPosts
          .map((post) => `
            <a class="related-card" href="${articleUrl(post.slug)}">
              <div class="highlight-meta">${escapeHtml(post.category)} &middot; ${escapeHtml(post.readTime)}</div>
              <h3 class="highlight-title">${escapeHtml(post.title)}</h3>
              <p class="highlight-copy">${escapeHtml(post.highlight)}</p>
            </a>
          `)
          .join("")}
      </div>
    </section>
  `;
}

function updatePostHead(post) {
  document.title = `${post.title} - Sweet Sensi`;

  const descriptionTag = document.querySelector('meta[name="description"]');
  if (descriptionTag) {
    descriptionTag.setAttribute("content", trimText(post.excerpt, 155));
  }
}

function setupNewsletterForms() {
  const forms = document.querySelectorAll("[data-newsletter-form]");

  forms.forEach((form) => {
    const feedback = form.querySelector("[data-newsletter-feedback]");
    const submitButton = form.querySelector('button[type="submit"]');

    if (!feedback) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const formData = new FormData(form);

      if (window.location.protocol === "file:") {
        feedback.textContent = "No arquivo local o cadastro nao envia. Publique no Netlify para ativar a newsletter.";
        feedback.classList.add("is-error");
        return;
      }

      feedback.textContent = "Enviando cadastro...";
      feedback.classList.remove("is-error");

      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Enviando...";
      }

      try {
        const response = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(formData).toString()
        });

        if (!response.ok) {
          throw new Error("Falha no envio");
        }

        form.reset();
        feedback.textContent = "Cadastro recebido. As proximas materias vao chegar no seu email.";
      } catch (error) {
        feedback.textContent = "Nao foi possivel enviar agora. Tente novamente em instantes.";
        feedback.classList.add("is-error");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = "Quero receber";
        }
      }
    });
  });
}

function renderPost(post, posts) {
  const container = document.getElementById("materiaPage");
  if (!container) return;

  if (!post) {
    container.innerHTML = renderEmptyState("Matéria não encontrada. Volte para a listagem e escolha outra publicação.");
    return;
  }

  updatePostHead(post);

  const contentMarkup = post.htmlContent || renderLocalBody(post);

  container.innerHTML = `
    <article class="materia-article">
      <section class="materia-hero">
        <div class="materia-heading">
          <div class="meta-line">
            <span>${escapeHtml(post.category)}</span>
            <span>&middot;</span>
            <span>${escapeHtml(formatDate(post.date))}</span>
            <span>&middot;</span>
            <span>${escapeHtml(post.readTime)}</span>
          </div>
          <h1 class="materia-title">${escapeHtml(post.title)}</h1>
          <p class="materia-excerpt">${escapeHtml(post.excerpt)}</p>
        </div>

        <aside class="materia-sidekick">
          <div class="aside-kicker">Ficha editorial</div>
          <div class="aside-list">
            <div>
              <div class="aside-item-label">Categoria</div>
              <div class="aside-item-value">${escapeHtml(post.category)}</div>
            </div>
            <div>
              <div class="aside-item-label">Publicação</div>
              <div class="aside-item-value">${escapeHtml(formatDate(post.date))}</div>
            </div>
            <div>
              <div class="aside-item-label">Assinatura</div>
              <div class="aside-item-value">${escapeHtml(post.author)}</div>
            </div>
          </div>
          <a class="aside-link" href="${escapeHtml(post.ctaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(post.ctaLabel)}</a>
        </aside>
      </section>

      <div class="materia-cover">
        <img src="${post.cover}" alt="${escapeHtml(post.coverAlt)}" />
      </div>

      <div class="materia-layout">
        <div class="materia-body">${contentMarkup}</div>

        <aside class="materia-aside">
          <div class="aside-kicker">Continua no ecossistema</div>
          <p class="aside-copy">
            Essa matéria foi pensada para aprofundar a chamada curta do Instagram e virar acervo vivo dentro do portal da Sweet Sensi.
          </p>
          <div class="aside-actions">
            <a class="aside-link" href="https://instagram.com/revistasweetsensi" target="_blank" rel="noopener noreferrer">Ver Instagram</a>
            <a class="editorial-back" href="./index.html">Mais matérias</a>
          </div>
        </aside>
      </div>

      ${renderRelatedPosts(posts, post.slug)}
    </article>
  `;
}

async function initEditorial() {
  const posts = await loadPosts();
  const page = document.body.dataset.page;

  if (page === "list") {
    renderHighlights(posts);
    renderList(posts);
  }

  if (page === "post") {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    const post = posts.find((item) => item.slug === slug) || posts[0];
    renderPost(post, posts);
  }

  setupNewsletterForms();
}

initEditorial();
