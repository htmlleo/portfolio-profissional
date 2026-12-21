const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add("visible");
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

const progress = document.querySelector(".scroll-progress");
const updateProgress = () => {
  const height = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${height > 0 ? (window.scrollY / height) * 100 : 0}%`;
};
window.addEventListener("scroll", updateProgress, { passive: true });
updateProgress();

const canvas = document.querySelector(".particles");
const context = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  particles = Array.from({ length: window.innerWidth < 700 ? 18 : 38 }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - .5) * .18,
    vy: (Math.random() - .5) * .18,
    r: Math.random() * 1.4 + .3
  }));
}

function drawParticles() {
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  particles.forEach((particle, index) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    if (particle.x < 0 || particle.x > window.innerWidth) particle.vx *= -1;
    if (particle.y < 0 || particle.y > window.innerHeight) particle.vy *= -1;
    context.beginPath();
    context.fillStyle = "rgba(187,242,70,.48)";
    context.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    context.fill();
    for (let j = index + 1; j < particles.length; j++) {
      const other = particles[j];
      const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
      if (distance < 95) {
        context.beginPath();
        context.strokeStyle = `rgba(115,170,255,${.08 * (1 - distance / 95)})`;
        context.moveTo(particle.x, particle.y);
        context.lineTo(other.x, other.y);
        context.stroke();
      }
    }
  });
  requestAnimationFrame(drawParticles);
}

resizeCanvas();
drawParticles();
window.addEventListener("resize", resizeCanvas);

document.querySelectorAll(".project-card, .mini-project, .contact-card").forEach((card) => {
  card.addEventListener("mousemove", (event) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    card.style.transform = `perspective(1200px) rotateX(${y * -2}deg) rotateY(${x * 2}deg) translateY(-2px)`;
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
  });
});

const chatWidget = document.querySelector(".chat-widget");
const chatLauncher = document.querySelector(".chat-launcher");
const chatClose = document.querySelector(".chat-close");
const chatMessages = document.querySelector(".chat-messages");
const chatForm = document.querySelector(".chat-form");
const chatInput = document.querySelector("#chat-input");
const quickActions = document.querySelector(".chat-quick-actions");
const conversation = [];
let handoffStarted = false;

function openChat() {
  chatWidget.classList.add("open");
  chatWidget.setAttribute("aria-hidden", "false");
  chatLauncher.style.display = "none";
  if (!chatMessages.dataset.started) {
    chatMessages.dataset.started = "true";
    addBotMessage("Olá! Sou o assistente virtual do Leonardo. Posso ajudar com habilidades, formação, projetos ou oportunidades profissionais.");
  }
  setTimeout(() => chatInput.focus(), 280);
}

function closeChat() {
  chatWidget.classList.remove("open");
  chatWidget.setAttribute("aria-hidden", "true");
  chatLauncher.style.display = "flex";
}

chatLauncher.addEventListener("click", openChat);
chatClose.addEventListener("click", closeChat);

function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `chat-message ${sender}`;
  message.textContent = text;
  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  conversation.push({ sender, text });
}

function addBotMessage(text) {
  addMessage(text, "bot");
}

function addHandoffMessage() {
  const message = document.createElement("div");
  message.className = "chat-message bot";
  message.append("Atendimento humano solicitado. O Leonardo recebeu os dados da conversa e continuará pelo WhatsApp.");
  const link = document.createElement("a");
  link.className = "handoff-link";
  link.href = "https://wa.me/5544999632980?text=Olá%20Leonardo%2C%20vim%20pelo%20seu%20portfólio.";
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = "Abrir conversa no WhatsApp";
  message.append(document.createElement("br"), link);
  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

async function notifyLeonardo(message) {
  if (handoffStarted) return;
  handoffStarted = true;
  const payload = new FormData();
  payload.append("_subject", "Novo contato pelo portfólio");
  payload.append("_captcha", "false");
  payload.append("_template", "table");
  payload.append("Mensagem", message);
  payload.append("Conversa", conversation.map(item => `${item.sender === "user" ? "Visitante" : "Assistente"}: ${item.text}`).join("\n"));
  payload.append("Página", window.location.href);
  payload.append("Data", new Date().toLocaleString("pt-BR"));
  try {
    await fetch("https://formsubmit.co/ajax/leovalvesestevao@gmail.com", {
      method: "POST",
      body: payload
    });
  } catch (error) {
    console.error("Não foi possível enviar a notificação por e-mail.", error);
  }
}

function botReply(message) {
  const text = message.toLowerCase();
  const workerUrl = (localStorage.getItem("portfolio-worker-url") || "").replace(/\/$/, "");
  if (workerUrl) {
    fetch(`${workerUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: localStorage.getItem("portfolio-chat-session") || crypto.randomUUID(),
        name: "Visitante",
        message
      })
    }).then(response => response.json()).then(data => {
      if (data.sessionId) localStorage.setItem("portfolio-chat-session", data.sessionId);
      addBotMessage(data.reply || "Não foi possível processar sua mensagem agora.");
      if (data.handoff) setTimeout(addHandoffMessage, 350);
    }).catch(() => {
      addBotMessage("Não foi possível conectar ao atendimento inteligente. Use o botão para falar no WhatsApp.");
    });
    return;
  }
  if (/whatsapp|contato|humano|pessoa|real|conversar|falar/.test(text)) {
    addBotMessage("Posso encaminhar sua solicitação ao Leonardo agora.");
    notifyLeonardo(message);
    setTimeout(addHandoffMessage, 450);
    return;
  }
  if (/habilidade|competência|tecnologia|python|sql|sqlite/.test(text)) {
    addBotMessage("Leonardo trabalha com Python, SQL, SQLite, análise de sistemas, levantamento de requisitos, modelagem de dados, testes funcionais e documentação. Também utiliza Matplotlib, Tkinter e ferramentas de apoio como GitHub Copilot.");
    return;
  }
  if (/fox|erp|projeto|sistema/.test(text)) {
    addBotMessage("O projeto FOX ERP Enterprise é um sistema desktop para micro e pequenas empresas, com 18 tabelas, módulos de estoque, compras, vendas, financeiro, relatórios e dashboard. Foi desenvolvido em Python, Tkinter e SQLite.");
    return;
  }
  if (/formação|faculdade|curso|acadêmico|unipar/.test(text)) {
    addBotMessage("Leonardo é Bacharel em Sistemas de Informação pela UNIPAR e concluiu cursos em Python, PHP para ambientes web e Gestão de Ameaças.");
    return;
  }
  if (/experiência|estágio|trabalho|trajetória/.test(text)) {
    addBotMessage("Ele realizou estágio obrigatório em TI na UNIPAR, atuando com desenvolvimento, análise e modelagem de dados, suporte técnico, testes e documentação de processos.");
    return;
  }
  if (/currículo|curriculo|pdf|download/.test(text)) {
    addBotMessage("Você pode baixar o currículo pelo botão “Baixar currículo” na página inicial.");
    return;
  }
  if (/vaga|oportunidade|contratar|disponível|disponivel/.test(text)) {
    addBotMessage("Leonardo está aberto a oportunidades presenciais, híbridas ou remotas em estágio e nível júnior.");
    return;
  }
  addBotMessage("Posso ajudar com habilidades, experiência, formação, projeto FOX ERP ou oportunidades. Se preferir, clique em “Falar comigo” para conversar com Leonardo pelo WhatsApp.");
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;
  addMessage(message, "user");
  chatInput.value = "";
  setTimeout(() => botReply(message), 350);
});

quickActions.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-message]");
  if (!button) return;
  const message = button.dataset.message;
  addMessage(message, "user");
  setTimeout(() => botReply(message), 350);
});
