/*
 * script.js · FacilAdmin: menu móvel, rolagem com compensação do cabeçalho, carrossel acessível
 * (pausa, teclado, movimento reduzido) e envio do formulário ao Formspree com validação por campo.
 */
/*
 * Medição com GoatCounter (decisão D5 de 10/11/2026): sem cookie e sem dado pessoal.
 * Só no site publicado; fica fora em localhost e em navegador automatizado (testes).
 */
const GOATCOUNTER_URL = "https://douglasabnovato.goatcounter.com/count";
const deveMedir = () =>
  !navigator.webdriver && !["localhost", "127.0.0.1", "[::1]", ""].includes(location.hostname);

if (deveMedir()) {
  const gc = document.createElement("script");
  gc.async = true;
  gc.src = "https://gc.zgo.at/count.js";
  gc.dataset.goatcounter = GOATCOUNTER_URL;
  document.head.appendChild(gc);
}

/* Registra um evento só com o nome; nada do que foi digitado vai junto. */
const registrarEvento = (nome) => {
  if (window.goatcounter && window.goatcounter.count) {
    window.goatcounter.count({ path: nome, title: nome, event: true });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector("header");
  const hamburger = document.querySelector(".hamburger-menu");
  const navMenu = document.querySelector(".nav-menu");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* A altura do cabeçalho vai para o CSS (scroll-margin-top), para nada parar atrás dele. */
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--altura-cabecalho", `${header.offsetHeight}px`);
  }).observe(header);

  /* Abre ou fecha o menu móvel e sincroniza aria-expanded. Aberto, o foco entra nele, e o que está atrás fica inerte. */
  const behindMenu = document.querySelectorAll(".skip-link, main, footer");
  const setMenu = (open) => {
    navMenu.classList.toggle("active", open);
    hamburger.setAttribute("aria-expanded", String(open));
    hamburger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    document.documentElement.style.overflow = open ? "hidden" : "";
    behindMenu.forEach((element) => { element.inert = open; });
    if (open) navMenu.querySelector("a").focus({ preventScroll: true });
  };

  hamburger.addEventListener("click", () => setMenu(!navMenu.classList.contains("active")));
  /* Se a tela alarga com o menu aberto (celular deitado), o botão some: fecha para não travar a página. */
  window.matchMedia("(max-width: 768px)").addEventListener("change", () => setMenu(false));
  /* Tocar fora do menu aberto também o fecha. O cursor de botão no html (style.css) faz o iPhone mandar esse toque. */
  document.addEventListener("click", (event) => {
    if (navMenu.classList.contains("active") && !event.target.closest(".nav-menu, .hamburger-menu")) {
      setMenu(false);
      hamburger.focus({ preventScroll: true });
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navMenu.classList.contains("active")) {
      setMenu(false);
      hamburger.focus();
    }
  });

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const targetId = anchor.getAttribute("href");
      if (targetId === "#") return;
      const target = document.querySelector(targetId);
      if (!target) return;
      event.preventDefault();
      setMenu(false);
      window.scrollTo({ top: target.offsetTop - header.offsetHeight, behavior: reduceMotion ? "auto" : "smooth" });
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  });

  const cards = Array.from(document.querySelectorAll(".carousel-card"));
  const label = document.getElementById("cardLabel");
  const pauseButton = document.getElementById("carouselPause");
  const carousel = document.getElementById("heroCarousel");
  let current = 0;
  let timer = null;
  let pausedByUser = reduceMotion;

  /* Mostra o slide atual e esconde os demais de leitores de tela. */
  const render = () => {
    cards.forEach((card, index) => {
      card.style.transform = `translateX(${current * -100}%)`;
      card.setAttribute("aria-hidden", String(index !== current));
    });
    label.textContent = cards[current].dataset.label;
  };

  /* Avança ou volta, de forma circular. */
  const move = (direction) => {
    current = (current + direction + cards.length) % cards.length;
    render();
  };

  /* Liga a troca automática a cada 5 s, se permitido. */
  const start = () => {
    if (pausedByUser || timer) return;
    timer = setInterval(() => move(1), 5000);
  };

  /* Para a troca automática. */
  const stop = () => {
    clearInterval(timer);
    timer = null;
  };

  /* Atualiza o botão de pausa (WCAG 2.2.2). */
  const syncPauseButton = () => {
    pauseButton.textContent = pausedByUser ? "Retomar" : "Pausar";
    pauseButton.setAttribute("aria-pressed", String(pausedByUser));
  };

  document.querySelectorAll(".carousel-nav [data-direction]").forEach((button) => {
    button.addEventListener("click", () => move(Number(button.dataset.direction)));
  });
  pauseButton.addEventListener("click", () => {
    pausedByUser = !pausedByUser;
    syncPauseButton();
    if (pausedByUser) stop();
    else start();
  });
  const widget = carousel.closest(".dashboard-widget");
  widget.addEventListener("mouseenter", stop);
  widget.addEventListener("mouseleave", start);
  widget.addEventListener("focusin", stop);
  widget.addEventListener("focusout", start);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  syncPauseButton();
  render();
  start();

  const form = document.getElementById("contact-form");
  const feedback = document.getElementById("form-feedback");
  const status = document.getElementById("form-status");
  const submitButton = form.querySelector(".btn-submit");
  const rules = {
    name: (value) => (value.length >= 3 ? "" : "Informe seu nome completo."),
    email: (value) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Informe um e-mail válido, como nome@exemplo.com."),
    phone: (value) => (value.replace(/\D/g, "").length >= 10 ? "" : "Informe o telefone com DDD."),
    message: (value) => (value.length >= 10 ? "" : "Conte em poucas palavras o número de unidades e o principal desafio."),
  };

  /* Valida um campo, mostra a mensagem ao lado e devolve se está ok. */
  const validateField = (name) => {
    const field = form.elements[name];
    const message = rules[name](field.value.trim());
    document.getElementById(`${name}-error`).textContent = message;
    field.setAttribute("aria-invalid", String(Boolean(message)));
    return !message;
  };

  Object.keys(rules).forEach((name) => {
    form.elements[name].addEventListener("blur", () => validateField(name));
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "";
    const invalid = Object.keys(rules).filter((name) => !validateField(name));
    if (invalid.length > 0) {
      form.elements[invalid[0]].focus();
      return;
    }

    const originalText = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.innerHTML = '<svg class="icone fa-spin" aria-hidden="true" focusable="false"><use href="#i-spinner"/></svg> Enviando...';

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      form.reset();
      registrarEvento("pedido-diagnostico");
      form.hidden = true;
      feedback.hidden = false;
      feedback.focus();
    } catch (error) {
      status.textContent = "Não foi possível enviar agora. Verifique sua conexão e tente de novo em alguns minutos. Seus dados continuam no formulário.";
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = originalText;
    }
  });

  document.getElementById("feedback-ok").addEventListener("click", () => {
    feedback.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });

  window.addEventListener("scroll", () => {
    header.classList.toggle("scrolled", window.scrollY > 50);
  }, { passive: true });
});
/* fim de script.js */
