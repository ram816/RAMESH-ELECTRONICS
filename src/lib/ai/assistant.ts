import { COMPANY_NAME, STORE_INFO, getAiConfig } from "@/lib/config";
import { formatInr } from "@/lib/commerce/pricing";
import { getProductLocalizedText } from "@/lib/i18n/translations";
import type { Product, SupportedLanguage } from "@/lib/types";

export interface AiAssistantReply {
  answer: string;
  language: SupportedLanguage;
  providerStatus: "disabled_grounded_lookup" | "gemini" | "openai";
  providerNotice: string;
  safetyRefusal: boolean;
  groundedProductSkus: string[];
  handoff: {
    phone: string;
    whatsappUrl: string;
    repairUrl: string;
  };
}

// Hard server-side safety filter blocking hazardous DIY electrical/refrigerant/high-voltage repairs
const HAZARDOUS_PATTERNS: RegExp[] = [
  /\b(open|disassemble|bypass|short|jump|solder|desolder|probe|touch)\b.*\b(capacitor|magnetron|pcb|circuit board|power supply|mains|wiring|fuse|compressor|inverter board|crt|high voltage|transformer)\b/i,
  /\b(capacitor|magnetron|high voltage|live wire|230v|240v|mains wiring|bypass fuse|refill gas|r32|r410|refrigerant gas|compressor wiring|short circuit|electric shock)\b/i,
  /\b(how to fix|how to repair|diy repair)\b.*\b(pcb|microwave|ac gas|compressor|wiring|motherboard|power board)\b/i,
  /(कैपेसिटर|मैग्नेट्रॉन|हाई वोल्टेज|लाइव वायर|बिजली का झटका|गैस भरना|फ्यूज बाईपास|पीसीबी खोल)/i,
  /(ಕೆಪಾಸಿಟರ್|ಮ್ಯಾಗ್ನೆಟ್ರಾನ್|ಹೈ ವೋಲ್ಟೇಜ್|ವಿದ್ಯುತ್ ಶಾಕ್|ಗ್ಯಾಸ್ ತುಂಬ|ಫ್ಯೂಸ್ ಬೈಪಾಸ್|ಪಿಸಿಬಿ ತೆರೆ)/i,
];

export function isHazardousElectricalQuery(message: string): boolean {
  return HAZARDOUS_PATTERNS.some((rx) => rx.test(message));
}

function getHazardousRefusalText(lang: SupportedLanguage): string {
  if (lang === "hi-IN") {
    return `सुरक्षा चेतावनी: ${COMPANY_NAME} खतरनाक इलेक्ट्रिकल, हाई-वोल्टेज (जैसे माइक्रोवेव मैग्नेट्रॉन, कैपेसिटर, मेन वायरिंग या AC गैस/कंप्रेसर) की DIY रिपेयर सलाह नहीं देता है। इससे गंभीर बिजली का झटका या आग लग सकती है। कृपया उपकरण बंद रखें, प्लग निकाल दें और हमारे प्रमाणित तकनीशियन के लिए WhatsApp (${STORE_INFO.phoneDisplay}) पर संदेश भेजें या रिपेयर बुक करें।`;
  }
  if (lang === "kn-IN") {
    return `ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆ: ${COMPANY_NAME} ಅಪಾಯಕಾರಿ ವಿದ್ಯುತ್, ಹೈ-ವೋಲ್ಟೇಜ್ (ಮೈಕ್ರೋವೇವ್ ಮ್ಯಾಗ್ನೆಟ್ರಾನ್, ಕೆಪಾಸಿಟರ್, ಮುಖ್ಯ ವೈರಿಂಗ್ ಅಥವಾ AC ಗ್ಯಾಸ್/ಕಂಪ್ರೆಸರ್) DIY ದುರಸ್ತಿ ಸಲಹೆಯನ್ನು ನೀಡುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಪ್ಲಗ್ ತೆಗೆಯಿರಿ ಮತ್ತು ನಮ್ಮ ಪ್ರಮಾಣೀಕೃತ ತಂತ್ರಜ್ಞರಿಗಾಗಿ WhatsApp (${STORE_INFO.phoneDisplay}) ಸಂದೇಶ ಕಳುಹಿಸಿ ಅಥವಾ ದುರಸ್ತಿ ಬುಕ್ ಮಾಡಿ.`;
  }
  return `Electrical Safety Refusal: ${COMPANY_NAME} cannot provide DIY instructions for hazardous electrical, high-voltage, microwave magnetron, capacitor, live mains wiring, or AC refrigerant/compressor repairs due to severe shock and fire risks. Please unplug the appliance safely, book a certified technician, or message us on WhatsApp (${STORE_INFO.phoneDisplay} — WhatsApp only, no phone calls).`;
}

function findMatchingProducts(query: string, products: Product[]): Product[] {
  const q = query.toLowerCase();
  const tokens = q.split(/[^a-z0-9\u0900-\u097f\u0c80-\u0cff]+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const scored = products
    .filter((p) => p.is_published)
    .map((p) => {
      const hay = [
        p.sku,
        p.model_number,
        p.brand,
        p.category,
        p.name_en,
        p.name_hi,
        p.name_kn,
        ...Object.entries(p.verified_specs).flat(),
      ]
        .join(" ")
        .toLowerCase();

      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok.length >= 4 ? 3 : 1;
      }
      if (q.includes(p.sku.toLowerCase()) || q.includes(p.model_number.toLowerCase())) {
        score += 10;
      }
      return { product: p, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map((s) => s.product);
}

function buildGroundedContext(products: Product[], lang: SupportedLanguage): string {
  const lines = products.map((p) => {
    const loc = getProductLocalizedText(p, lang);
    const specs = Object.entries(p.verified_specs)
      .map(([k, v]) => `${k}: ${v}`)
      .join("; ");
    return [
      `SKU: ${p.sku}`,
      `Model: ${p.model_number}`,
      `Name: ${loc.name}`,
      `Brand: ${p.brand}`,
      `Category: ${p.category}`,
      `MRP: ${formatInr(p.mrp_paise)}`,
      `Selling Price (Incl. ${p.gst_rate_pct}% GST): ${formatInr(p.price_paise)}`,
      `Stock: ${p.stock_qty > 0 ? `${p.stock_qty} available` : "Out of stock"}`,
      `Warranty: ${loc.warranty}`,
      `Verified Specs: ${specs}`,
    ].join(" | ");
  });

  return [
    `STORE: ${COMPANY_NAME}`,
    `CONTACT: ${STORE_INFO.phoneDisplay}, ${STORE_INFO.address}`,
    `REPAIR SERVICES: TV, Washing Machine, Refrigerator, AC, Microwave, PCB, Other Appliances (In-shop or Home visit with owner-approved estimate).`,
    `APPROVED PRODUCTS:`,
    ...(lines.length ? lines : ["(No published products matched this specific query.)"]),
  ].join("\n");
}

function buildDeterministicGroundedAnswer(
  query: string,
  matched: Product[],
  lang: SupportedLanguage
): string {
  const isRepairIntent = /(repair|service|broken|fault|not working|technician|booking|track|रिपेयर|सर्विस|खराब|ದುರಸ್ತಿ|ಸೇವೆ)/i.test(
    query
  );

  if (matched.length > 0) {
    const summaries = matched.map((p) => {
      const loc = getProductLocalizedText(p, lang);
      const specs = Object.entries(p.verified_specs)
        .slice(0, 4)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
      const stockLabel =
        p.stock_qty > 0
          ? lang === "hi-IN"
            ? `स्टॉक: ${p.stock_qty}`
            : lang === "kn-IN"
            ? `ಸ್ಟಾಕ್: ${p.stock_qty}`
            : `In stock (${p.stock_qty})`
          : lang === "hi-IN"
          ? "स्टॉक समाप्त"
          : lang === "kn-IN"
          ? "ಸ್ಟಾಕ್ ಇಲ್ಲ"
          : "Out of stock";

      return `• ${loc.name} [SKU: ${p.sku}] — ${formatInr(p.price_paise)} (MRP ${formatInr(
        p.mrp_paise
      )}, GST ${p.gst_rate_pct}% incl.), ${stockLabel}. Specs: ${specs}. Warranty: ${loc.warranty}`;
    });

    if (lang === "hi-IN") {
      return `सत्यापित स्टोर रिकॉर्ड से मिली जानकारी:\n${summaries.join(
        "\n"
      )}\nअधिक जानकारी के लिए केवल WhatsApp (${STORE_INFO.phoneDisplay}) पर संदेश भेजें (कॉल न करें)।`;
    }
    if (lang === "kn-IN") {
      return `ಪರಿಶೀಲಿಸಿದ ಅಂಗಡಿ ದಾಖಲೆಗಳಿಂದ ಮಾಹಿತಿ:\n${summaries.join(
        "\n"
      )}\nಹೆಚ್ಚಿನ ವಿವರಗಳಿಗಾಗಿ WhatsApp (${STORE_INFO.phoneDisplay}) ನಲ್ಲಿ ಮಾತ್ರ ಸಂದೇಶ ಕಳುಹಿಸಿ.`;
    }
    return `Here is what is listed in our verified store records:\n${summaries.join(
      "\n"
    )}\nFor availability or installation help, please message us on WhatsApp (${STORE_INFO.phoneDisplay} — WhatsApp only).`;
  }

  if (isRepairIntent) {
    if (lang === "hi-IN") {
      return `${COMPANY_NAME} में टीवी, वॉशिंग मशीन, रेफ्रिजरेटर, एसी, माइक्रोवेव और अन्य उपकरणों की आसान रिपेयर सेवा उपलब्ध है। कृपया रिपेयर पेज से अनुरोध बुक करें या WhatsApp (${STORE_INFO.phoneDisplay}) पर संदेश भेजें; हम आपको रिपेयर चार्ज और सर्विस चार्ज का कोटेशन देंगे।`;
    }
    if (lang === "kn-IN") {
      return `${COMPANY_NAME} ನಲ್ಲಿ ಟಿವಿ, ವಾಷಿಂಗ್ ಮೆಷಿನ್, ರೆಫ್ರಿಜರೇಟರ್, ಎಸಿ, ಮೈಕ್ರೋವೇವ್ ಮತ್ತು ಇತರ ಉಪಕರಣಗಳ ಸುಲಭ ದುರಸ್ತಿ ಸೇವೆ ಲಭ್ಯವಿದೆ. ದುರಸ್ತಿ ಪುಟದಲ್ಲಿ ಬುಕ್ ಮಾಡಿ ಅಥವಾ WhatsApp (${STORE_INFO.phoneDisplay}) ಸಂದೇಶ ಕಳುಹಿಸಿ.`;
    }
    return `${COMPANY_NAME} offers easy in-shop and home-visit repair for TV, Washing Machine, Refrigerator, AC, Microwave, and other appliances. Submit a repair booking (no OTP required) or message us on WhatsApp (${STORE_INFO.phoneDisplay}) to receive your Repair Charge + Service Charge quotation.`;
  }

  if (lang === "hi-IN") {
    return `यह जानकारी हमारे सत्यापित उत्पाद या सेवा रिकॉर्ड में उपलब्ध नहीं है। कृपया केवल WhatsApp (${STORE_INFO.phoneDisplay}) पर संदेश भेजें।`;
  }
  if (lang === "kn-IN") {
    return `ಈ ಮಾಹಿತಿಯು ನಮ್ಮ ಪರಿಶೀಲಿಸಿದ ಉತ್ಪನ್ನ ಅಥವಾ ಸೇವಾ ದಾಖಲೆಗಳಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು WhatsApp (${STORE_INFO.phoneDisplay}) ನಲ್ಲಿ ಮಾತ್ರ ಸಂದೇಶ ಕಳುಹಿಸಿ.`;
  }
  return `I could not find that exact item or specification in our verified store records. Please message our team directly on WhatsApp (${STORE_INFO.phoneDisplay} — WhatsApp only, no phone calls).`;
}

export async function generateGroundedAiReply(params: {
  message: string;
  language: SupportedLanguage;
  approvedProducts: Product[];
}): Promise<AiAssistantReply> {
  const { message, language, approvedProducts } = params;
  const handoff = {
    phone: STORE_INFO.phoneDisplay,
    whatsappUrl: `https://wa.me/${STORE_INFO.whatsappNumber}`,
    repairUrl: "/repairs",
  };

  // 1. Always enforce hard safety refusal first (even if external LLM is enabled)
  if (isHazardousElectricalQuery(message)) {
    return {
      answer: getHazardousRefusalText(language),
      language,
      providerStatus: getAiConfig().enabled ? (getAiConfig().provider as "gemini" | "openai") : "disabled_grounded_lookup",
      providerNotice: "Safety policy enforced server-side.",
      safetyRefusal: true,
      groundedProductSkus: [],
      handoff,
    };
  }

  const matched = findMatchingProducts(message, approvedProducts);
  const aiCfg = getAiConfig();

  // 2. If external AI provider is configured server-side, call it with strict grounding
  if (aiCfg.enabled && aiCfg.provider === "gemini" && aiCfg.apiKey) {
    try {
      const context = buildGroundedContext(matched.length ? matched : approvedProducts.slice(0, 5), language);
      const systemInstruction = [
        `You are the official store assistant for ${COMPANY_NAME}.`,
        `Respond strictly in language code ${language}.`,
        `RULES: Only use facts explicitly present in the APPROVED CONTEXT below.`,
        `NEVER invent specifications, prices, discounts, stock, warranty terms, or repair diagnoses.`,
        `NEVER give hazardous DIY electrical or refrigerant repair instructions.`,
        `If information is missing from context, say so clearly and direct the user to call ${STORE_INFO.phoneDisplay}.`,
        `APPROVED CONTEXT:\n${context}`,
      ].join("\n");

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        aiCfg.model || "gemini-2.5-flash"
      )}:generateContent?key=${encodeURIComponent(aiCfg.apiKey)}`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: message }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 350 },
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return {
            answer: text,
            language,
            providerStatus: "gemini",
            providerNotice: `Grounded response via server Gemini adapter (${aiCfg.model}).`,
            safetyRefusal: false,
            groundedProductSkus: matched.map((p) => p.sku),
            handoff,
          };
        }
      }
    } catch {
      // Explicit transparent degradation — never pretend failed call succeeded via LLM
    }
  }

  // 3. Explicit provider-disabled grounded lookup
  return {
    answer: buildDeterministicGroundedAnswer(message, matched, language),
    language,
    providerStatus: "disabled_grounded_lookup",
    providerNotice:
      "External generative AI provider is disabled (no server API key configured). Showing strictly grounded lookup from approved store records.",
    safetyRefusal: false,
    groundedProductSkus: matched.map((p) => p.sku),
    handoff,
  };
}
