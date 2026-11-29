import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { products } from '../data/products';
import { Order } from '../data/types';

function getClient(apiVersion?: 'v1' | 'v1beta'): GoogleGenAI {
  let apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    dotenv.config({ override: true });
    apiKey = process.env.GEMINI_API_KEY;
  }
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is not configured. Set it in backend/.env.');
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
  });
}

// --- 1. AI Chat Assistant (Stateful, Streaming-ready) ---
export async function chatWithAssistant(
  userMessage: string,
  previousInteractionId?: string
): Promise<{ text: string; interactionId: string }> {
  const ai = getClient();
  const productSummary = products.map(p =>
    `${p.name} (${p.category}) - ₹${p.price}/${p.unit} | Stock: ${p.stock} | Delivery: ${p.deliveryTime} | Brand: ${p.brand}`
  ).join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: `You are BuildFast's AI assistant — an expert in construction materials.
You help contractors, builders, and site managers order materials with 1-hour delivery.
Always be concise and practical. When recommending products, include pricing and stock info.
Today's available products:
${productSummary}

Rules:
- Suggest specific products from the list above when users ask about materials.
- Always mention the ₹ price and delivery time.
- For quantities, help calculate based on area (e.g., bricks per sq ft, cement bags per cubic meter).
- If a product is out of stock, say so and suggest alternatives.`,
    input: userMessage,
    ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
  });

  return {
    text: interaction.output_text || 'Sorry, I could not generate a response.',
    interactionId: interaction.id,
  };
}

// --- 2. Image-Based Material Recognition ---
export async function recognizeMaterial(imageBase64: string, mimeType: string): Promise<string> {
  const ai = getClient();
  const productNames = products.map(p => p.name).join(', ');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: `You are a construction material recognition expert. 
Identify the material in the image and match it to our catalog if possible.
Our catalog includes: ${productNames}
Respond with: 1) Material name 2) Likely use-case 3) Best matching product from catalog 4) Recommended quantity for typical use.`,
    input: [
      {
        type: 'text',
        text: 'What construction material is shown in this image? Match it to our product catalog.',
      },
      {
        type: 'image',
        data: imageBase64,
        mime_type: mimeType,
      },
    ],
  });

  return interaction.output_text || 'Could not identify the material.';
}

// --- 3. AI Order Status Summarizer + ETA Prediction ---
export async function summarizeOrderStatus(order: Order): Promise<string> {
  const ai = getClient();
  const statusMessages: Record<string, string> = {
    confirmed: 'Order confirmed and being picked at warehouse.',
    picked: 'Items picked and being loaded onto delivery vehicle.',
    dispatched: 'On the way to your site.',
    delivered: 'Delivered successfully.',
  };

  const orderSummary = `
Order ID: ${order.id}
Customer: ${order.customerName}
Items: ${order.items.map(i => `${i.quantity}x ${i.product.name}`).join(', ')}
Total: ₹${order.total}
Status: ${order.status} — ${statusMessages[order.status]}
Ordered at: ${order.createdAt}
Estimated Delivery: ${order.estimatedDelivery}
Delivery Address: ${order.address}
`;

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: `You are a friendly delivery status assistant for BuildFast, a 1-hour construction materials delivery service.
Write a short, friendly 2-3 sentence status update for the customer. 
Include what's happening now and when to expect delivery. Use simple language.`,
    input: `Generate a customer-facing status update for this order:\n${orderSummary}`,
  });

  return interaction.output_text || 'Your order is being processed.';
}

// --- 4. Voice TTS — Generate Delivery Confirmation Audio ---
export async function generateDeliveryAudio(message: string): Promise<string> {
  const ai = getClient('v1beta');
  const interaction = await ai.interactions.create({
    model: 'gemini-3.8-flash-tts',
    input: [
      {
        type: 'user_input',
        content: [
          {
            type: 'text',
            text: message,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'clear, friendly, and helpful',
              },
            ],
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [{ voice: 'Puck' }],
    },
  });

  return interaction.output_audio?.data ?? '';
}

// --- 5. Smart Search using AI ---
export async function smartSearch(query: string): Promise<{ ids: string[]; explanation: string }> {
  const ai = getClient();
  const productList = products.map(p =>
    `ID:${p.id} | ${p.name} | ${p.category} | Tags: ${p.tags.join(',')}`
  ).join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction: `You are a construction materials search engine. Given a user query, return the most relevant product IDs from the catalog.
Respond ONLY in this JSON format: {"ids": ["p1","p3"], "explanation": "one sentence why"}`,
    input: `Catalog:\n${productList}\n\nQuery: "${query}"\n\nReturn top 5 matching product IDs as JSON.`,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Top matching product IDs from the catalog',
          },
          explanation: {
            type: 'string',
            description: 'One-sentence explanation of why these products match',
          },
        },
        required: ['ids', 'explanation'],
      },
    },
  });

  try {
    const parsed = JSON.parse(interaction.output_text || '{}');
    return { ids: parsed.ids || [], explanation: parsed.explanation || '' };
  } catch {
    return { ids: [], explanation: 'Search failed.' };
  }
}
