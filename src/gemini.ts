import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { Message } from "./types";

function getGenAI() {
  // Prioritize the user-selected API key from the platform dialog
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || '';
  return new GoogleGenAI({ apiKey });
}

export async function* streamChat(messages: Message[]) {
  // switching to gemini-3.1-pro-preview for highest mathematical reasoning accuracy
  const model = "gemini-3.1-pro-preview";
  
  const ai = getGenAI();
  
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
    const response = await ai.models.generateContentStream({
      model,
      contents: [
        ...chatHistory,
        { role: 'user', parts: [{ text: lastMessage }] }
      ],
      config: {
        systemInstruction,
        temperature: 0.1,
        topP: 0.1,
        topK: 1,
      }
    });

    for await (const chunk of response) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("Requested entity was not found")) {
      // This is a sign from the platform that the key might be invalid or needs resetting
      console.warn("API Key might be invalid, requesting re-selection might be needed.");
    }
    console.error("Gemini Math Streaming Error:", error);
    throw error;
  }
}

