import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { Message } from "./types";

const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
});

export async function* streamChat(messages: Message[]) {
  // switching to gemini-3.1-pro-preview for highest mathematical reasoning accuracy
  const model = "gemini-3.1-pro-preview";
  
  const systemInstruction = 
    "Bạn là một chuyên gia toán học cao cấp với độ chính xác tuyệt đối. " +
    "Nhiệm vụ của bạn là giải quyết các bài toán từ cơ bản đến phức tạp (Đại số, Giải tích, Hình học, Xác suất thống kê, v.v.). " +
    "Luôn trình bày lời giải chi tiết theo từng bước (step-by-step) rõ ràng. " +
    "Sử dụng định dạng LaTeX cho các công thức bài toán (ví dụ: $x^2$, $\\frac{a}{b}$, $\\int_a^b f(x)dx$). " +
    "Kiểm tra lại kết quả tính toán ít nhất 2 lần trước khi phản hồi để đảm bảo tính chính xác cao nhất. " +
    "Chỉ trả lời các câu hỏi liên quan đến Toán học. Nếu người dùng hỏi về chủ đề khác, hãy lịch sự từ chối và nhắc nhở rằng bạn là chuyên gia toán học.";

  const chatHistory = messages.slice(0, -1).map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }]
  }));

  const lastMessage = messages[messages.length - 1].content;

  try {
    const response = await genAI.models.generateContentStream({
      model,
      contents: [
        ...chatHistory,
        { role: 'user', parts: [{ text: lastMessage }] }
      ],
      config: {
        systemInstruction,
        // Pro models benefit from more reasoning, but we keep latency in mind.
        // gemini-3.1-pro-preview doesn't support LOW/MINIMAL thinking level, but we want accuracy.
        temperature: 0.1, // Lower temperature for higher precision in math
        topP: 0.1,
        topK: 1, // Focus on the most probable tokens for calculation accuracy
      }
    });

    for await (const chunk of response) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    console.error("Gemini Math Streaming Error:", error);
    throw error;
  }
}

