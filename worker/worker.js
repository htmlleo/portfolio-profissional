const json = (body, status = 200, origin = "*") => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = env.ALLOWED_ORIGIN || "*";

    if (request.method === "OPTIONS") {
      return json({ ok: true }, 200, origin);
    }

    if (request.method === "POST" && url.pathname === "/api/chat") {
      const payload = await request.json();
      const sessionId = String(payload.sessionId || crypto.randomUUID()).slice(0, 100);
      const message = String(payload.message || "").trim().slice(0, 500);
      if (!message) return json({ error: "Mensagem vazia" }, 400, origin);

      const key = `chat:${sessionId}`;
      const previous = await env.PORTFOLIO_KV.get(key, "json") || { messages: [], handoff: false };
      previous.messages.push({ role: "user", text: message, at: new Date().toISOString() });
      previous.name = String(payload.name || previous.name || "Visitante").slice(0, 100);

      const handoff = /whatsapp|humano|pessoa|real|conversar|contato|falar/i.test(message);
      if (handoff) previous.handoff = true;

      await env.PORTFOLIO_KV.put(key, JSON.stringify(previous), { expirationTtl: 60 * 60 * 24 * 30 });

      if (handoff) {
        const notification = await sendWhatsAppNotification(env, previous.name, message);
        await sendEmailNotification(env, previous.name, previous.messages);
        return json({
          reply: "Sua solicitação foi registrada. Você já pode continuar a conversa no WhatsApp.",
          handoff: true,
          whatsappSent: notification,
        }, 200, origin);
      }

      return json({
        reply: getSmartReply(message),
        handoff: false,
        sessionId,
      }, 200, origin);
    }

    if (request.method === "GET" && url.pathname === "/api/conversations") {
      if (!env.PANEL_SECRET) return json({ error: "PANEL_SECRET não configurado" }, 503, origin);
      const authorization = request.headers.get("Authorization") || "";
      if (authorization !== `Bearer ${env.PANEL_SECRET}`) return json({ error: "Não autorizado" }, 401, origin);

      const list = await env.PORTFOLIO_KV.list({ prefix: "chat:", limit: 100 });
      const conversations = [];
      for (const item of list.keys) {
        const chat = await env.PORTFOLIO_KV.get(item.name, "json");
        if (chat) conversations.push({
          name: chat.name,
          handoff: chat.handoff,
          createdAt: chat.messages[0]?.at || "",
          lastMessage: chat.messages.at(-1)?.text || "",
          summary: chat.messages.slice(-3).map(value => value.text).join(" · ")
        });
      }
      conversations.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return json(conversations, 200, origin);
    }

    return json({ error: "Rota não encontrada" }, 404, origin);
  }
};

function getSmartReply(message) {
  const text = message.toLowerCase();
  if (/habilidade|python|sql|sqlite/.test(text)) return "Leonardo trabalha com Python, SQL, SQLite, análise de sistemas, requisitos, modelagem de dados e testes funcionais.";
  if (/fox|erp|projeto/.test(text)) return "O FOX ERP Enterprise é um sistema de gestão desktop com 18 tabelas inter-relacionadas e módulos de estoque, vendas, compras, financeiro e relatórios.";
  if (/formação|faculdade|unipar/.test(text)) return "Leonardo é Bacharel em Sistemas de Informação pela UNIPAR.";
  if (/estágio|experiência|trabalho/.test(text)) return "Ele atuou em estágio obrigatório de TI com desenvolvimento, dados, suporte, testes e documentação.";
  if (/vaga|oportunidade|contratar/.test(text)) return "Leonardo está disponível para estágio ou nível júnior, presencial, híbrido ou remoto.";
  return "Posso ajudar com habilidades, formação, experiência, projetos ou oportunidades. Para atendimento humano, digite: quero falar com Leonardo.";
}

async function sendWhatsAppNotification(env, name, message) {
  if (!env.META_TOKEN || !env.META_PHONE_NUMBER_ID) return false;
  const response = await fetch(`https://graph.facebook.com/v21.0/${env.META_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.META_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: env.LEONARDO_WHATSAPP,
      type: "text",
      text: { body: `Novo atendimento pelo portfólio\nNome: ${name}\nMensagem: ${message}\n\nAbra o painel administrativo para continuar o atendimento.` }
    })
  });
  return response.ok;
}

async function sendEmailNotification(env, name, messages) {
  if (!env.LEONARDO_EMAIL) return false;
  await fetch("https://formsubmit.co/ajax/" + env.LEONARDO_EMAIL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      _subject: "Novo atendimento pelo portfólio",
      nome: name,
      conversa: messages.map(item => `${item.role}: ${item.text}`).join("\n")
    })
  }).catch(() => false);
  return true;
}
