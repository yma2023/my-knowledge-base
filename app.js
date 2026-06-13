const articleList = document.querySelector("[data-article-list]");
const articleViewer = document.querySelector("[data-article-viewer]");
const articleShell = document.querySelector("[data-article-shell]");
const articleBack = document.querySelector("[data-article-back]");

const state = {
  articles: [],
};

const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (char) => {
    const escapes = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return escapes[char];
  });

const formatDate = (value) => value.replaceAll("-", ".");

const stripMetadata = (markdown) =>
  markdown
    .replace(/^---\s*\n[\s\S]*?\n---\s*\n/, "")
    .replace(/^<!--\s*\n[\s\S]*?\n-->\s*\n/, "");

const renderInline = (value) =>
  escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

const renderMarkdown = (markdown) => {
  const lines = stripMetadata(markdown).trim().split(/\r?\n/);
  const html = [];
  let paragraph = [];
  let listItems = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    html.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };

  const flushList = () => {
    if (listItems.length === 0) return;
    html.push(`<ul>${listItems.map((item) => `<li>${renderInline(item)}</li>`).join("")}</ul>`);
    listItems = [];
  };

  lines.forEach((line) => {
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      return;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      return;
    }

    const listItem = trimmed.match(/^-\s+(.+)$/);
    if (listItem) {
      flushParagraph();
      listItems.push(listItem[1]);
      return;
    }

    flushList();
    paragraph.push(trimmed);
  });

  flushParagraph();
  flushList();

  return html.join("");
};

const renderList = (articles) => {
  articleList.innerHTML = articles
    .map(
      (article) => `
        <article class="article-card">
          <div class="article-card__meta">
            <time datetime="${article.date}">${formatDate(article.date)}</time>
            <span>${escapeHtml(article.category)}</span>
          </div>
          <h3><a href="#article/${article.slug}">${escapeHtml(article.title)}</a></h3>
          <p>${escapeHtml(article.summary)}</p>
        </article>
      `
    )
    .join("");
};

const showList = () => {
  articleViewer.hidden = true;
  document.querySelector("#articles").hidden = false;
};

const showArticle = async (slug) => {
  const article = state.articles.find((item) => item.slug === slug);
  if (!article) {
    showList();
    return;
  }

  articleShell.innerHTML = `
    <header class="article-reader__header">
      <div class="article-card__meta">
        <time datetime="${article.date}">${formatDate(article.date)}</time>
        <span>${escapeHtml(article.category)}</span>
      </div>
      <h1>${escapeHtml(article.title)}</h1>
      <p>${escapeHtml(article.summary)}</p>
    </header>
    <div class="article-body article-body--embedded">読み込み中...</div>
  `;

  document.querySelector("#articles").hidden = true;
  articleViewer.hidden = false;
  articleViewer.scrollIntoView({ block: "start" });

  const response = await fetch(article.path);
  if (!response.ok) throw new Error(`${article.path} を読み込めませんでした`);
  const markdown = await response.text();
  articleShell.querySelector(".article-body").innerHTML = renderMarkdown(markdown);
};

const route = () => {
  const match = location.hash.match(/^#article\/(.+)$/);
  if (match) {
    showArticle(match[1]).catch((error) => {
      articleShell.innerHTML = `<p class="article-error">${escapeHtml(error.message)}</p>`;
      articleViewer.hidden = false;
    });
    return;
  }

  showList();
};

articleBack.addEventListener("click", () => {
  history.pushState("", document.title, location.pathname + location.search + "#articles");
  route();
});

window.addEventListener("hashchange", route);

fetch("articles/index.json")
  .then((response) => {
    if (!response.ok) throw new Error("articles/index.json を読み込めませんでした");
    return response.json();
  })
  .then((articles) => {
    state.articles = articles;
    renderList(articles);
    route();
  })
  .catch((error) => {
    articleList.innerHTML = `<p class="article-error">${escapeHtml(error.message)}</p>`;
  });
