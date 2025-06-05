import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

export async function getExplanation(
  question: string,
  userAnswer: string,
  correctAnswer: string,
  allAnswers: string[] = []
) {
  const answerOptions = allAnswers
    .map((answer, index) => `${String.fromCharCode(97 + index)}) ${answer}`)
    .join("\n");

  const prompt = `Question: ${question}

Available answers:
${answerOptions}

User selected: ${userAnswer}
Correct answer: ${correctAnswer}

Please explain why the user's answer was incorrect and why the correct answer is right. Reference the specific options in your explanation.`;

  try {
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash-preview-05-20",
      contents: prompt,
    });
    return response.text || "";
  } catch (error) {
    console.error("Error getting explanation:", error);
    return "Unable to generate explanation at this time.";
  }
}

// New streaming chat function using Google GenAI library
export async function sendChatMessage(
  message: string,
  history: Array<{ role: "user" | "assistant"; content: string }> = [],
  onStream?: (chunk: string) => void
): Promise<string> {
  try {
    // Build conversation context as a single prompt (including history)
    let conversationContext =
      "You are a helpful quiz assistant. You help students understand quiz questions and concepts. Provide clear, educational explanations.\n\n";

    if (history.length > 0) {
      conversationContext += "Previous conversation:\n";
      history.forEach((msg) => {
        conversationContext += `${
          msg.role === "user" ? "User" : "Assistant"
        }: ${msg.content}\n`;
      });
      conversationContext += "\n";
    }

    conversationContext += `User: ${message}`;

    // Use streaming API
    const response = await genAI.models.generateContentStream({
      model: "gemini-2.5-flash-preview-05-20",
      contents: conversationContext,
    });

    let fullResponse = "";

    for await (const chunk of response) {
      const chunkText = chunk.text || "";
      if (chunkText) {
        fullResponse += chunkText;
        onStream?.(chunkText);
      }
    }

    return fullResponse;
  } catch (error) {
    console.error("Error in chat stream:", error);

    // Fallback to non-streaming if streaming fails
    try {
      // Build conversation context as a single prompt for fallback
      let conversationContext =
        "You are a helpful quiz assistant. You help students understand quiz questions and concepts. Provide clear, educational explanations.\n\n";

      if (history.length > 0) {
        conversationContext += "Previous conversation:\n";
        history.forEach((msg) => {
          conversationContext += `${
            msg.role === "user" ? "User" : "Assistant"
          }: ${msg.content}\n`;
        });
        conversationContext += "\n";
      }

      conversationContext += `User: ${message}`;

      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash-preview-05-20",
        contents: conversationContext,
      });

      const responseText = response.text || "";
      onStream?.(responseText);
      return responseText;
    } catch (fallbackError) {
      console.error("Fallback also failed:", fallbackError);
      const errorMessage = "Unable to generate response at this time.";
      onStream?.(errorMessage);
      return errorMessage;
    }
  }
}
